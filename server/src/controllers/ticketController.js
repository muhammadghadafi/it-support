const { Op } = require('sequelize');
const { sequelize, Ticket, TicketLog, User, Category, Comment } = require('../models');
const { paginate, paginated, checkEnum, toId, pick } = require('../utils/helpers');
const { STATUSES, PRIORITIES } = require('../utils/constants');
const { checkTransition, statusTimestamps } = require('../utils/ticketFlow');
const { emitToTicket, notify, userRoom } = require('../utils/realtime');
const { uploadImage } = require('../services/cloudinaryService');

const STATUS_LABEL = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed' };

const USER_ATTRS = ['id', 'username', 'email', 'avatarUrl', 'department'];
const LIST_INCLUDE = [
  { model: User, as: 'reporter', attributes: USER_ATTRS },
  { model: User, as: 'technician', attributes: USER_ATTRS },
  { model: Category, attributes: ['id', 'name'] }
];
const SORTS = {
  newest: [['createdAt', 'DESC']],
  oldest: [['createdAt', 'ASC']],
  priority: [['priority', 'DESC'], ['createdAt', 'DESC']] // urutan ENUM: low < medium < high < urgent
};

async function findTicketDetail(id) {
  return Ticket.findByPk(id, {
    include: [
      ...LIST_INCLUDE,
      { model: Comment, include: [{ model: User, attributes: USER_ATTRS }] },
      { model: TicketLog, include: [{ model: User, as: 'actor', attributes: ['id', 'username', 'role'] }] }
    ],
    order: [
      [Comment, 'createdAt', 'ASC'],
      [TicketLog, 'createdAt', 'ASC']
    ]
  });
}

async function ensureCategory(categoryId) {
  if (categoryId === undefined) return;
  const category = toId(categoryId) && (await Category.findByPk(categoryId));
  if (!category) throw { name: 'BadRequest', message: 'Category not found' };
}

async function uploadAttachment(file) {
  try {
    return await uploadImage(file);
  } catch {
    throw { name: 'ServiceUnavailable', message: 'Failed to upload attachment, please try again' };
  }
}

// aiSuggestion bisa datang sebagai objek (JSON) atau string (multipart/form-data)
function parseSuggestion(value) {
  if (value && typeof value === 'object') return value;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

// Tiket yang boleh dilihat di list, sesuai role
function scopeByRole({ role, userId }) {
  if (role === 'admin') return {};
  if (role === 'technician') return { [Op.or]: [{ technicianId: userId }, { userId }] };
  return { userId };
}

class TicketController {
  static async list(req, res, next) {
    try {
      const { search, status, priority, categoryId, technicianId, sort = 'newest', page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const where = { [Op.and]: [scopeByRole(req.loginInfo)] };

      if (search) {
        where[Op.and].push({
          [Op.or]: [{ title: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }]
        });
      }
      if (status) where.status = checkEnum(status, STATUSES, 'status');
      if (priority) where.priority = checkEnum(priority, PRIORITIES, 'priority');
      if (categoryId) where.categoryId = toId(categoryId) ?? 0;
      if (technicianId && req.loginInfo.role === 'admin') {
        where.technicianId = technicianId === 'unassigned' ? null : (toId(technicianId) ?? 0);
      }
      checkEnum(sort, Object.keys(SORTS), 'sort');

      const result = await Ticket.findAndCountAll({
        where,
        include: LIST_INCLUDE,
        order: SORTS[sort],
        limit: pageSize,
        offset,
        distinct: true
      });
      res.status(200).json(paginated(result, currentPage, pageSize));
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { title, description, categoryId, priority, aiSuggestion } = req.body ?? {};
      await ensureCategory(categoryId);

      const ticket = Ticket.build({
        title,
        description,
        categoryId,
        priority,
        aiSuggestion: parseSuggestion(aiSuggestion),
        userId: req.loginInfo.userId
      });
      await ticket.validate(); // validasi dulu supaya tidak ada file yatim di Cloudinary
      if (req.file) ticket.attachmentUrl = await uploadAttachment(req.file);

      await sequelize.transaction(async (transaction) => {
        await ticket.save({ transaction });
        await TicketLog.create(
          { ticketId: ticket.id, actorId: req.loginInfo.userId, action: 'created', toStatus: 'open' },
          { transaction }
        );
      });

      notify(req, ['role:admin'], {
        type: 'ticket_created',
        ticket,
        message: `New ticket from ${req.loginInfo.username}`
      });
      res.status(201).json({ data: await findTicketDetail(ticket.id) });
    } catch (err) {
      next(err);
    }
  }

  static async detail(req, res, next) {
    try {
      res.status(200).json({ data: await findTicketDetail(req.resource.id) });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const ticket = req.resource;
      if (req.loginInfo.role !== 'admin' && ticket.status !== 'open') {
        throw { name: 'Forbidden', message: 'Ticket can only be edited while status is open' };
      }

      const fields = pick(req.body, ['title', 'description', 'categoryId', 'priority']);
      await ensureCategory(fields.categoryId);
      ticket.set(fields);
      await ticket.validate();
      if (req.file) ticket.attachmentUrl = await uploadAttachment(req.file);
      await ticket.save();

      const detail = await findTicketDetail(ticket.id);
      emitToTicket(req, ticket.id, 'ticket:updated', detail);
      res.status(200).json({ data: detail });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const ticket = req.resource;
      if (req.loginInfo.role !== 'admin' && ticket.status !== 'open') {
        throw { name: 'Forbidden', message: 'Ticket can only be deleted while status is open' };
      }

      await ticket.destroy();
      emitToTicket(req, ticket.id, 'ticket:deleted', { id: ticket.id });
      res.status(200).json({ message: `Ticket #${ticket.id} deleted` });
    } catch (err) {
      next(err);
    }
  }

  static async assign(req, res, next) {
    try {
      const ticket = toId(req.params.id) && (await Ticket.findByPk(req.params.id));
      if (!ticket) throw { name: 'NotFound', message: 'Ticket not found' };
      if (ticket.status === 'closed') throw { name: 'BadRequest', message: 'Closed ticket cannot be assigned' };

      const { technicianId } = req.body ?? {};
      const technician = toId(technicianId) && (await User.findByPk(technicianId));
      if (!technician || technician.role !== 'technician') {
        throw { name: 'BadRequest', message: 'Technician not found' };
      }

      await sequelize.transaction(async (transaction) => {
        await ticket.update({ technicianId: technician.id }, { transaction });
        await TicketLog.create(
          {
            ticketId: ticket.id,
            actorId: req.loginInfo.userId,
            action: 'assigned',
            note: `Assigned to ${technician.username}`
          },
          { transaction }
        );
      });

      const detail = await findTicketDetail(ticket.id);
      emitToTicket(req, ticket.id, 'ticket:updated', detail);
      notify(req, [userRoom(technician.id)], {
        type: 'assigned',
        ticket,
        message: `You were assigned to ticket #${ticket.id}`
      });
      notify(req, [userRoom(ticket.userId)], {
        type: 'assigned',
        ticket,
        message: `${technician.username} is handling your ticket`
      });
      res.status(200).json({ data: detail });
    } catch (err) {
      next(err);
    }
  }

  static async updateStatus(req, res, next) {
    try {
      const ticket = req.resource;
      const { status, note } = req.body ?? {};
      if (!status) throw { name: 'BadRequest', message: 'Status is required' };
      checkEnum(status, STATUSES, 'status');
      checkTransition(ticket, status, req.loginInfo);

      const from = ticket.status;
      await sequelize.transaction(async (transaction) => {
        await ticket.update({ status, ...statusTimestamps(from, status) }, { transaction });
        await TicketLog.create(
          {
            ticketId: ticket.id,
            actorId: req.loginInfo.userId,
            action: 'status_changed',
            fromStatus: from,
            toStatus: status,
            note: note || null
          },
          { transaction }
        );
      });

      const detail = await findTicketDetail(ticket.id);
      emitToTicket(req, ticket.id, 'ticket:updated', detail);
      notify(req, [userRoom(ticket.userId), ticket.technicianId && userRoom(ticket.technicianId)], {
        type: 'status_changed',
        ticket,
        message: `${req.loginInfo.username} changed status to ${STATUS_LABEL[status]}`
      });
      res.status(200).json({ data: detail });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = TicketController;

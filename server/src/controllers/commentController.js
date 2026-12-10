const { Comment, User } = require('../models');
const { emitToTicket, notify, userRoom } = require('../utils/realtime');

const AUTHOR = { model: User, attributes: ['id', 'username', 'email', 'avatarUrl', 'role'] };

class CommentController {
  static async list(req, res, next) {
    try {
      const comments = await Comment.findAll({
        where: { ticketId: req.resource.id },
        include: [AUTHOR],
        order: [['createdAt', 'ASC']]
      });
      res.status(200).json({ data: comments });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const ticket = req.resource;
      if (ticket.status === 'closed') throw { name: 'BadRequest', message: 'Cannot comment on a closed ticket' };

      const { content } = req.body ?? {};
      const created = await Comment.create({
        content: typeof content === 'string' ? content.trim() : content,
        ticketId: ticket.id,
        userId: req.loginInfo.userId
      });
      const comment = await Comment.findByPk(created.id, { include: [AUTHOR] });

      emitToTicket(req, ticket.id, 'comment:new', comment);
      notify(req, [userRoom(ticket.userId), ticket.technicianId && userRoom(ticket.technicianId)], {
        type: 'comment',
        ticket,
        message: `${req.loginInfo.username} commented on ticket #${ticket.id}`
      });
      res.status(201).json({ data: comment });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const { id, ticketId } = req.resource;
      await req.resource.destroy();
      emitToTicket(req, ticketId, 'comment:deleted', { id, ticketId });
      res.status(200).json({ message: 'Comment deleted' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CommentController;

const { Ticket, Comment, Article } = require('../models');
const { toId } = require('../utils/helpers');

const isAdmin = (login) => login.role === 'admin';

// canView: boleh melihat (kalau tidak → 404 supaya id milik orang lain tidak ketahuan)
// canEdit: boleh mengubah/menghapus (kalau tidak → 403)
const RESOURCES = {
  ticket: {
    model: Ticket,
    label: 'Ticket',
    canView: (t, login) => isAdmin(login) || t.userId === login.userId || t.technicianId === login.userId,
    canEdit: (t, login) => isAdmin(login) || t.userId === login.userId
  },
  comment: {
    model: Comment,
    label: 'Comment',
    canView: () => true,
    canEdit: (c, login) => isAdmin(login) || c.userId === login.userId
  },
  article: {
    model: Article,
    label: 'Article',
    canView: (a, login) => a.isPublished || login.role !== 'user',
    canEdit: (a, login) => isAdmin(login) || a.authorId === login.userId
  }
};

const authorization = (type, action = 'view') => async (req, res, next) => {
  try {
    const { model, label, canView, canEdit } = RESOURCES[type];
    const id = toId(req.params.id);
    const data = id && (await model.findByPk(id));

    if (!data || !canView(data, req.loginInfo)) throw { name: 'NotFound', message: `${label} not found` };
    if (action === 'edit' && !canEdit(data, req.loginInfo)) throw { name: 'Forbidden' };

    req.resource = data;
    next();
  } catch (err) {
    next(err);
  }
};

const onlyRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.loginInfo.role) ? next() : next({ name: 'Forbidden' });

module.exports = authorization;
module.exports.onlyRole = onlyRole;
module.exports.canViewTicket = RESOURCES.ticket.canView;

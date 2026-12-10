const { Op } = require('sequelize');
const { sequelize, User } = require('../models');
const { paginate, paginated, checkEnum, toId } = require('../utils/helpers');
const { ROLES } = require('../utils/constants');

// Jumlah tiket aktif (open + in_progress) milik teknisi, dihitung di database
const activeTickets = [
  sequelize.literal(
    `(SELECT COUNT(*)::int FROM "Tickets" t WHERE t."technicianId" = "User"."id" AND t."status" IN ('open', 'in_progress'))`
  ),
  'activeTickets'
];

class UserController {
  static async list(req, res, next) {
    try {
      const { search, role, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const where = {};

      if (search) {
        where[Op.or] = [{ username: { [Op.iLike]: `%${search}%` } }, { email: { [Op.iLike]: `%${search}%` } }];
      }
      if (role) where.role = checkEnum(role, ROLES, 'role');

      const result = await User.findAndCountAll({ where, order: [['username', 'ASC']], limit: pageSize, offset });
      res.status(200).json(paginated(result, currentPage, pageSize));
    } catch (err) {
      next(err);
    }
  }

  static async technicians(req, res, next) {
    try {
      const technicians = await User.findAll({
        where: { role: 'technician' },
        attributes: ['id', 'username', 'email', 'avatarUrl', activeTickets],
        order: [['username', 'ASC']]
      });
      res.status(200).json({ data: technicians });
    } catch (err) {
      next(err);
    }
  }

  static async updateRole(req, res, next) {
    try {
      const user = toId(req.params.id) && (await User.findByPk(req.params.id));
      if (!user) throw { name: 'NotFound', message: 'User not found' };
      if (user.id === req.loginInfo.userId) throw { name: 'BadRequest', message: 'You cannot change your own role' };

      const { role } = req.body ?? {};
      if (!role) throw { name: 'BadRequest', message: 'Role is required' };
      checkEnum(role, ROLES, 'role');

      await user.update({ role });
      res.status(200).json({ data: user });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = UserController;

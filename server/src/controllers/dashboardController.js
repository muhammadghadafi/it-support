const { Op, fn, literal } = require('sequelize');
const { sequelize, Ticket, Category, User } = require('../models');
const { STATUSES, PRIORITIES } = require('../utils/constants');

// Ubah hasil COUNT ... GROUP BY jadi objek { nilai: jumlah } dengan semua kunci terisi
const countBy = (rows, key, keys) =>
  Object.fromEntries(keys.map((k) => [k, Number(rows.find((r) => r[key] === k)?.count ?? 0)]));

// Zona waktu dari browser (mis. "Asia/Jakarta") supaya "hari ini" di grafik sesuai waktu lokal
function safeTimeZone(tz) {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: tz }).resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

class DashboardController {
  static async stats(req, res, next) {
    try {
      const { role, userId } = req.loginInfo;
      const isAdmin = role === 'admin';
      const timeZone = safeTimeZone(req.query.tz || 'UTC');
      const where = isAdmin ? {} : { technicianId: userId };

      const [statusRows, priorityRows, categoryRows, categories, avgRow, trend, recent] = await Promise.all([
        Ticket.count({ where, group: ['status'] }),
        Ticket.count({ where, group: ['priority'] }),
        Ticket.count({ where, group: ['categoryId'] }),
        Category.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] }),
        Ticket.findOne({
          where: { ...where, resolvedAt: { [Op.ne]: null } },
          attributes: [[fn('AVG', literal('EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600')), 'hours']],
          raw: true
        }),
        sequelize.query(
          `WITH today AS (SELECT (now() AT TIME ZONE :timeZone)::date AS day)
           SELECT to_char(d.day, 'YYYY-MM-DD') AS date, COUNT(t.id)::int AS created
           FROM today, generate_series(today.day - 6, today.day, interval '1 day') AS d(day)
           LEFT JOIN "Tickets" t ON (t."createdAt" AT TIME ZONE :timeZone)::date = d.day::date
             AND (CAST(:technicianId AS int) IS NULL OR t."technicianId" = :technicianId)
           GROUP BY d.day ORDER BY d.day`,
          {
            replacements: { technicianId: isAdmin ? null : userId, timeZone },
            type: sequelize.QueryTypes.SELECT
          }
        ),
        Ticket.findAll({
          where,
          include: [{ model: User, as: 'reporter', attributes: ['id', 'username'] }],
          order: [['createdAt', 'DESC']],
          limit: 5
        })
      ]);

      const byStatus = countBy(statusRows, 'status', STATUSES);
      const data = {
        total: Object.values(byStatus).reduce((sum, n) => sum + n, 0),
        active: byStatus.open + byStatus.in_progress,
        byStatus,
        byPriority: countBy(priorityRows, 'priority', PRIORITIES),
        byCategory: categories.map((c) => ({
          id: c.id,
          name: c.name,
          count: Number(categoryRows.find((r) => r.categoryId === c.id)?.count ?? 0)
        })),
        avgResolutionHours: avgRow.hours == null ? null : Math.round(Number(avgRow.hours) * 10) / 10,
        trend,
        recent
      };

      if (isAdmin) {
        data.unassigned = await Ticket.count({ where: { technicianId: null, status: { [Op.ne]: 'closed' } } });
        data.workload = await User.findAll({
          where: { role: 'technician' },
          attributes: [
            'id',
            'username',
            [literal(`(SELECT COUNT(*)::int FROM "Tickets" t WHERE t."technicianId" = "User"."id" AND t."status" IN ('open', 'in_progress'))`), 'active'],
            [literal(`(SELECT COUNT(*)::int FROM "Tickets" t WHERE t."technicianId" = "User"."id" AND t."status" IN ('resolved', 'closed'))`), 'done']
          ],
          order: [['username', 'ASC']]
        });
      }

      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = DashboardController;

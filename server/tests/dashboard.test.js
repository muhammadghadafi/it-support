const request = require('supertest');
const app = require('../src/app');
const { Ticket } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;

beforeAll(async () => {
  ctx = await seedBase();
  const { users, categories } = ctx;
  const base = { description: 'D', userId: users.user.id, categoryId: categories.hardware.id };
  const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000);
  const fourHoursAgo = new Date(Date.now() - 4 * 3600 * 1000);

  await Ticket.bulkCreate([
    { ...base, title: 'A', priority: 'urgent' },
    { ...base, title: 'B', technicianId: users.tech.id, status: 'in_progress' },
    { ...base, title: 'C', technicianId: users.tech.id, status: 'resolved', createdAt: twoHoursAgo, resolvedAt: new Date() },
    {
      ...base,
      title: 'D',
      technicianId: users.tech2.id,
      categoryId: categories.software.id,
      status: 'closed',
      createdAt: fourHoursAgo,
      resolvedAt: new Date(),
      closedAt: new Date()
    }
  ]);
});

afterAll(() => sequelize.close());

describe('GET /api/dashboard/stats', () => {
  it('admin: statistik global', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);

    const { data } = res.body;
    expect(data).toMatchObject({
      total: 4,
      active: 2,
      unassigned: 1,
      byStatus: { open: 1, in_progress: 1, resolved: 1, closed: 1 },
      byPriority: { low: 0, medium: 3, high: 0, urgent: 1 },
      byCategory: [
        { name: 'Hardware', count: 3 },
        { name: 'Software', count: 1 }
      ],
      avgResolutionHours: 3
    });
    expect(data.trend).toHaveLength(7);
    expect(data.trend.reduce((sum, d) => sum + d.created, 0)).toBe(4);
    expect(data.recent).toHaveLength(4);
    expect(data.workload).toEqual([
      expect.objectContaining({ username: 'Tech', active: 1, done: 1 }),
      expect.objectContaining({ username: 'Tech2', active: 0, done: 1 })
    ]);
  });

  it('teknisi: hanya tiket miliknya', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.tech));
    const { data } = res.body;
    expect(data).toMatchObject({ total: 2, active: 1, avgResolutionHours: 2 });
    expect(data.trend.reduce((sum, d) => sum + d.created, 0)).toBe(2);
    expect(data).not.toHaveProperty('workload');
  });

  it('avgResolutionHours null kalau belum ada yang selesai', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.tech2));
    expect(res.body.data.total).toBe(1);

    await Ticket.update({ resolvedAt: null }, { where: { technicianId: ctx.users.tech2.id } });
    const after = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.tech2));
    expect(after.body.data.avgResolutionHours).toBeNull();
  });

  it('tren mengikuti zona waktu dari query tz', async () => {
    const today = (tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());

    const jakarta = await request(app).get('/api/dashboard/stats?tz=Asia/Jakarta').set(bearer(ctx.tokens.admin));
    expect(jakarta.body.data.trend.at(-1).date).toBe(today('Asia/Jakarta'));

    const invalid = await request(app).get('/api/dashboard/stats?tz=Planet/Mars').set(bearer(ctx.tokens.admin));
    expect(invalid.status).toBe(200);
    expect(invalid.body.data.trend.at(-1).date).toBe(today('UTC'));
  });

  it('403 user biasa', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(403);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Ticket, 'count').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get('/api/dashboard/stats').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

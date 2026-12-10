const request = require('supertest');
const app = require('../src/app');
const { Ticket, User } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;

beforeAll(async () => {
  ctx = await seedBase();
  const base = { description: 'D', categoryId: ctx.categories.hardware.id, userId: ctx.users.user.id };
  await Ticket.bulkCreate([
    { ...base, title: 'A', technicianId: ctx.users.tech.id },
    { ...base, title: 'B', technicianId: ctx.users.tech.id, status: 'in_progress' },
    { ...base, title: 'C', technicianId: ctx.users.tech.id, status: 'closed' }
  ]);
});

afterAll(() => sequelize.close());

describe('GET /api/users', () => {
  it('200 admin melihat semua user tanpa password', async () => {
    const res = await request(app).get('/api/users').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);
    expect(res.body.totalItems).toBe(5);
    expect(res.body.data[0]).not.toHaveProperty('password');
  });

  it('search & filter role', async () => {
    const bySearch = await request(app).get('/api/users?search=TECH2').set(bearer(ctx.tokens.admin));
    expect(bySearch.body.data.map((u) => u.username)).toEqual(['Tech2']);

    const byRole = await request(app).get('/api/users?role=technician').set(bearer(ctx.tokens.admin));
    expect(byRole.body.totalItems).toBe(2);

    const badRole = await request(app).get('/api/users?role=boss').set(bearer(ctx.tokens.admin));
    expect(badRole.status).toBe(400);
  });

  it('403 bukan admin', async () => {
    const res = await request(app).get('/api/users').set(bearer(ctx.tokens.tech));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/users/technicians', () => {
  it('200 daftar teknisi + jumlah tiket aktif', async () => {
    const res = await request(app).get('/api/users/technicians').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      expect.objectContaining({ username: 'Tech', activeTickets: 2 }),
      expect.objectContaining({ username: 'Tech2', activeTickets: 0 })
    ]);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(User, 'findAll').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get('/api/users/technicians').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('PATCH /api/users/:id/role', () => {
  it('200 admin menjadikan user teknisi', async () => {
    const res = await request(app)
      .patch(`/api/users/${ctx.users.user2.id}/role`)
      .set(bearer(ctx.tokens.admin))
      .send({ role: 'technician' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: ctx.users.user2.id, role: 'technician' });
  });

  it('400 role kosong / tidak valid', async () => {
    const empty = await request(app).patch(`/api/users/${ctx.users.user.id}/role`).set(bearer(ctx.tokens.admin)).send({});
    expect(empty.status).toBe(400);
    expect(empty.body.message).toBe('Role is required');

    const invalid = await request(app)
      .patch(`/api/users/${ctx.users.user.id}/role`)
      .set(bearer(ctx.tokens.admin))
      .send({ role: 'boss' });
    expect(invalid.status).toBe(400);
  });

  it('400 mengubah role diri sendiri', async () => {
    const res = await request(app)
      .patch(`/api/users/${ctx.users.admin.id}/role`)
      .set(bearer(ctx.tokens.admin))
      .send({ role: 'user' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('You cannot change your own role');
  });

  it('404 user tidak ada', async () => {
    const res = await request(app).patch('/api/users/9999/role').set(bearer(ctx.tokens.admin)).send({ role: 'user' });
    expect(res.status).toBe(404);
  });
});

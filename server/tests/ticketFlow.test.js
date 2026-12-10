const request = require('supertest');
const app = require('../src/app');
const { Ticket, User } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;

beforeAll(async () => {
  ctx = await seedBase();
});

afterAll(() => sequelize.close());

const makeTicket = (attrs = {}) =>
  Ticket.create({
    title: 'Wi-Fi putus',
    description: 'Sering disconnect',
    categoryId: ctx.categories.hardware.id,
    userId: ctx.users.user.id,
    ...attrs
  });

const changeStatus = (ticket, token, body) =>
  request(app).patch(`/api/tickets/${ticket.id}/status`).set(bearer(token)).send(body);

describe('PATCH /api/tickets/:id/assign', () => {
  it('200 admin assign ke teknisi + log', async () => {
    const ticket = await makeTicket();
    const res = await request(app)
      .patch(`/api/tickets/${ticket.id}/assign`)
      .set(bearer(ctx.tokens.admin))
      .send({ technicianId: ctx.users.tech.id });

    expect(res.status).toBe(200);
    expect(res.body.data.technician).toMatchObject({ id: ctx.users.tech.id });
    expect(res.body.data.TicketLogs.at(-1)).toMatchObject({
      action: 'assigned',
      note: 'Assigned to Tech',
      actor: { username: 'Admin' }
    });
  });

  it('400 target bukan teknisi / tidak ada / kosong', async () => {
    const ticket = await makeTicket();
    for (const technicianId of [ctx.users.user.id, 9999, undefined]) {
      const res = await request(app)
        .patch(`/api/tickets/${ticket.id}/assign`)
        .set(bearer(ctx.tokens.admin))
        .send({ technicianId });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Technician not found');
    }
  });

  it('400 tiket sudah closed', async () => {
    const ticket = await makeTicket({ status: 'closed' });
    const res = await request(app)
      .patch(`/api/tickets/${ticket.id}/assign`)
      .set(bearer(ctx.tokens.admin))
      .send({ technicianId: ctx.users.tech.id });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Closed ticket cannot be assigned');
  });

  it('403 bukan admin', async () => {
    const ticket = await makeTicket();
    const res = await request(app)
      .patch(`/api/tickets/${ticket.id}/assign`)
      .set(bearer(ctx.tokens.tech))
      .send({ technicianId: ctx.users.tech.id });
    expect(res.status).toBe(403);
  });

  it('404 tiket tidak ada', async () => {
    const res = await request(app)
      .patch('/api/tickets/9999/assign')
      .set(bearer(ctx.tokens.admin))
      .send({ technicianId: ctx.users.tech.id });
    expect(res.status).toBe(404);
  });

  it('500 transaksi gagal, technicianId tidak berubah', async () => {
    const ticket = await makeTicket();
    const spy = jest.spyOn(User, 'findByPk');
    spy.mockResolvedValueOnce(ctx.users.admin).mockResolvedValueOnce(ctx.users.tech);
    const logSpy = jest.spyOn(require('../src/models').TicketLog, 'create').mockRejectedValueOnce(new Error('db'));

    const res = await request(app)
      .patch(`/api/tickets/${ticket.id}/assign`)
      .set(bearer(ctx.tokens.admin))
      .send({ technicianId: ctx.users.tech.id });
    expect(res.status).toBe(500);
    await ticket.reload();
    expect(ticket.technicianId).toBeNull();
    spy.mockRestore();
    logSpy.mockRestore();
  });
});

describe('PATCH /api/tickets/:id/status: alur lengkap', () => {
  it('open → in_progress → resolved → reopen → resolved → closed', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });

    let res = await changeStatus(ticket, ctx.tokens.tech, { status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('in_progress');

    res = await changeStatus(ticket, ctx.tokens.tech, { status: 'resolved', note: 'Driver Wi-Fi diupdate' });
    expect(res.body.data.status).toBe('resolved');
    expect(res.body.data.resolvedAt).not.toBeNull();

    res = await changeStatus(ticket, ctx.tokens.user, { status: 'in_progress', note: 'Masih putus' });
    expect(res.body.data.status).toBe('in_progress');
    expect(res.body.data.resolvedAt).toBeNull();

    await changeStatus(ticket, ctx.tokens.tech, { status: 'resolved' });
    res = await changeStatus(ticket, ctx.tokens.user, { status: 'closed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('closed');
    expect(res.body.data.closedAt).not.toBeNull();

    const logs = res.body.data.TicketLogs.map((l) => `${l.fromStatus}>${l.toStatus}`);
    expect(logs).toEqual([
      'open>in_progress',
      'in_progress>resolved',
      'resolved>in_progress',
      'in_progress>resolved',
      'resolved>closed'
    ]);
    expect(res.body.data.TicketLogs[1].note).toBe('Driver Wi-Fi diupdate');
  });

  it('admin boleh semua transisi termasuk close paksa', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });
    expect((await changeStatus(ticket, ctx.tokens.admin, { status: 'in_progress' })).status).toBe(200);
    expect((await changeStatus(ticket, ctx.tokens.admin, { status: 'closed' })).status).toBe(200);

    const openTicket = await makeTicket();
    expect((await changeStatus(openTicket, ctx.tokens.admin, { status: 'closed' })).status).toBe(200);
  });
});

describe('PATCH /api/tickets/:id/status: ditolak', () => {
  it('400 status kosong / tidak dikenal', async () => {
    const ticket = await makeTicket();
    const empty = await changeStatus(ticket, ctx.tokens.admin, {});
    expect(empty.status).toBe(400);
    expect(empty.body.message).toBe('Status is required');

    const unknown = await changeStatus(ticket, ctx.tokens.admin, { status: 'done' });
    expect(unknown.status).toBe(400);
  });

  it('400 transisi tidak ada di alur', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });
    const res = await changeStatus(ticket, ctx.tokens.admin, { status: 'resolved' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Cannot change status from open to resolved');

    const closed = await makeTicket({ status: 'closed' });
    const reopenClosed = await changeStatus(closed, ctx.tokens.admin, { status: 'open' });
    expect(reopenClosed.status).toBe(400);
  });

  it('400 mulai dikerjakan sebelum di-assign', async () => {
    const ticket = await makeTicket();
    const res = await changeStatus(ticket, ctx.tokens.admin, { status: 'in_progress' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Ticket must be assigned to a technician first');
  });

  it('403 pelapor tidak boleh memulai / me-resolve sendiri', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });
    const start = await changeStatus(ticket, ctx.tokens.user, { status: 'in_progress' });
    expect(start.status).toBe(403);
    expect(start.body.message).toBe('You are not allowed to change status to in_progress');

    const progress = await makeTicket({ technicianId: ctx.users.tech.id, status: 'in_progress' });
    expect((await changeStatus(progress, ctx.tokens.user, { status: 'resolved' })).status).toBe(403);
    expect((await changeStatus(progress, ctx.tokens.user, { status: 'closed' })).status).toBe(403);
  });

  it('403 teknisi tidak boleh close / reopen', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id, status: 'resolved' });
    expect((await changeStatus(ticket, ctx.tokens.tech, { status: 'closed' })).status).toBe(403);
    expect((await changeStatus(ticket, ctx.tokens.tech, { status: 'in_progress' })).status).toBe(403);
  });

  it('404 teknisi lain / user lain', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });
    expect((await changeStatus(ticket, ctx.tokens.tech2, { status: 'in_progress' })).status).toBe(404);
    expect((await changeStatus(ticket, ctx.tokens.user2, { status: 'in_progress' })).status).toBe(404);
  });

  it('500 transaksi gagal, status tidak berubah', async () => {
    const ticket = await makeTicket({ technicianId: ctx.users.tech.id });
    const { TicketLog } = require('../src/models');
    const spy = jest.spyOn(TicketLog, 'create').mockRejectedValueOnce(new Error('db'));
    const res = await changeStatus(ticket, ctx.tokens.tech, { status: 'in_progress' });
    expect(res.status).toBe(500);
    await ticket.reload();
    expect(ticket.status).toBe('open');
    spy.mockRestore();
  });
});

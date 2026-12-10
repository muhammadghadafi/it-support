const { createServer } = require('node:http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const app = require('../src/app');
const initSocket = require('../src/socket');
const { Ticket } = require('../src/models');
const { signToken } = require('../src/utils/jwt');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
let server;
let io;
let url;
let clients = {};
let ticket;

const connect = (token) =>
  new Promise((resolve, reject) => {
    const socket = ioClient(url, { auth: { token }, transports: ['websocket'], reconnection: false });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => {
      socket.close();
      reject(err);
    });
  });

// Tunggu satu event; gagal kalau tidak datang dalam batas waktu
const waitFor = (socket, event, ms = 1500) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), ms);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

// Pastikan event TIDAK datang
const expectNone = (socket, event, ms = 300) =>
  new Promise((resolve, reject) => {
    const handler = () => reject(new Error(`unexpected ${event}`));
    socket.once(event, handler);
    setTimeout(() => {
      socket.off(event, handler);
      resolve();
    }, ms);
  });

const join = (socket, ticketId) => socket.emitWithAck('ticket:join', ticketId);

beforeAll(async () => {
  ctx = await seedBase();
  server = createServer(app);
  io = initSocket(server, app.get('allowedOrigins'));
  app.set('io', io);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;

  for (const role of ['admin', 'tech', 'tech2', 'user', 'user2']) {
    clients[role] = await connect(ctx.tokens[role]);
  }

  ticket = await Ticket.create({
    title: 'Laptop lemot',
    description: 'Lama sekali',
    categoryId: ctx.categories.hardware.id,
    userId: ctx.users.user.id
  });
});

afterAll(async () => {
  Object.values(clients).forEach((socket) => socket.close());
  io.close();
  await sequelize.close();
});

describe('Koneksi socket', () => {
  it('ditolak tanpa token / token tidak valid / user tidak ada', async () => {
    await expect(connect(undefined)).rejects.toThrow('Unauthorized');
    await expect(connect('ngasal')).rejects.toThrow('Unauthorized');
    await expect(connect(signToken({ id: 9999 }))).rejects.toThrow('Unauthorized');
  });
});

describe('ticket:join', () => {
  it('pelapor & admin boleh join, orang lain ditolak', async () => {
    expect(await join(clients.user, ticket.id)).toEqual({ ok: true });
    expect(await join(clients.admin, ticket.id)).toEqual({ ok: true });
    expect(await join(clients.user2, ticket.id)).toEqual({ ok: false, message: 'Ticket not found' });
    expect(await join(clients.tech, ticket.id)).toEqual({ ok: false, message: 'Ticket not found' });
    expect(await join(clients.user, 'abc')).toEqual({ ok: false, message: 'Ticket not found' });
  });

  it('error database dibalas dengan pesan', async () => {
    const spy = jest.spyOn(Ticket, 'findByPk').mockRejectedValueOnce(new Error('db'));
    expect(await join(clients.user, ticket.id)).toEqual({ ok: false, message: 'Failed to join ticket' });
    spy.mockRestore();
  });

  it('tanpa callback ack tidak membuat server crash', async () => {
    clients.user2.emit('ticket:join', ticket.id);
    expect(await join(clients.user2, ticket.id)).toEqual({ ok: false, message: 'Ticket not found' });
  });
});

describe('Event realtime dari aksi REST', () => {
  it('tiket baru → notifikasi ke admin', async () => {
    const notif = waitFor(clients.admin, 'notification:new');
    await request(server)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user2))
      .send({ title: 'Keyboard rusak', description: 'Tombol A mati', categoryId: ctx.categories.hardware.id });

    expect(await notif).toMatchObject({ type: 'ticket_created', title: 'Keyboard rusak', message: 'New ticket from User2' });
  });

  it('assign → room tiket menerima update, teknisi & pelapor dapat notifikasi', async () => {
    const updated = waitFor(clients.user, 'ticket:updated');
    const techNotif = waitFor(clients.tech, 'notification:new');
    const userNotif = waitFor(clients.user, 'notification:new');
    const adminSilent = expectNone(clients.admin, 'notification:new');

    await request(server)
      .patch(`/api/tickets/${ticket.id}/assign`)
      .set(bearer(ctx.tokens.admin))
      .send({ technicianId: ctx.users.tech.id });

    expect((await updated).technician).toMatchObject({ id: ctx.users.tech.id });
    expect(await techNotif).toMatchObject({ type: 'assigned', ticketId: ticket.id, message: `You were assigned to ticket #${ticket.id}` });
    expect(await userNotif).toMatchObject({ message: 'Tech is handling your ticket' });
    await adminSilent; // pelaku aksi tidak menerima notifikasinya sendiri
  });

  it('komentar → comment:new di room + notifikasi ke pihak lain', async () => {
    expect(await join(clients.tech, ticket.id)).toEqual({ ok: true });

    const inRoom = waitFor(clients.tech, 'comment:new');
    const techNotif = waitFor(clients.tech, 'notification:new');
    const userSilent = expectNone(clients.user, 'notification:new');

    const res = await request(server)
      .post(`/api/tickets/${ticket.id}/comments`)
      .set(bearer(ctx.tokens.user))
      .send({ content: 'Tolong dicek hari ini ya' });

    expect((await inRoom).content).toBe('Tolong dicek hari ini ya');
    expect(await techNotif).toMatchObject({ type: 'comment', message: `User commented on ticket #${ticket.id}` });
    await userSilent;

    const deleted = waitFor(clients.tech, 'comment:deleted');
    await request(server).delete(`/api/comments/${res.body.data.id}`).set(bearer(ctx.tokens.user));
    expect(await deleted).toEqual({ id: res.body.data.id, ticketId: ticket.id });
  });

  it('ubah status → ticket:updated + notifikasi ke pelapor', async () => {
    const updated = waitFor(clients.user, 'ticket:updated');
    const userNotif = waitFor(clients.user, 'notification:new');

    await request(server)
      .patch(`/api/tickets/${ticket.id}/status`)
      .set(bearer(ctx.tokens.tech))
      .send({ status: 'in_progress' });

    expect((await updated).status).toBe('in_progress');
    expect(await userNotif).toMatchObject({ type: 'status_changed', message: 'Tech changed status to In Progress' });
  });

  it('status tiket yang belum di-assign → notifikasi hanya ke pelapor', async () => {
    const lone = await Ticket.create({
      title: 'Sendiri',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user2.id
    });
    const notif = waitFor(clients.user2, 'notification:new');
    await request(server).patch(`/api/tickets/${lone.id}/status`).set(bearer(ctx.tokens.admin)).send({ status: 'closed' });
    expect(await notif).toMatchObject({ ticketId: lone.id, message: 'Admin changed status to Closed' });
  });

  it('edit tiket → ticket:updated, setelah leave tidak menerima lagi', async () => {
    const editable = await Ticket.create({
      title: 'Edit aku',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id
    });
    await join(clients.admin, editable.id);

    const updated = waitFor(clients.admin, 'ticket:updated');
    await request(server).put(`/api/tickets/${editable.id}`).set(bearer(ctx.tokens.user)).send({ title: 'Sudah diedit' });
    expect((await updated).title).toBe('Sudah diedit');

    clients.admin.emit('ticket:leave', editable.id);
    await new Promise((r) => setTimeout(r, 100));
    const silent = expectNone(clients.admin, 'ticket:deleted');
    await request(server).delete(`/api/tickets/${editable.id}`).set(bearer(ctx.tokens.user));
    await silent;
  });

  it('hapus tiket → ticket:deleted ke room', async () => {
    const removable = await Ticket.create({
      title: 'Hapus aku',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id
    });
    await join(clients.user, removable.id);
    const deleted = waitFor(clients.user, 'ticket:deleted');
    await request(server).delete(`/api/tickets/${removable.id}`).set(bearer(ctx.tokens.admin));
    expect(await deleted).toEqual({ id: removable.id });
  });
});

const request = require('supertest');
const app = require('../src/app');
const { Ticket, Comment } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
let ticket;

beforeAll(async () => {
  ctx = await seedBase();
  ticket = await Ticket.create({
    title: 'VPN tidak konek',
    description: 'Error 809',
    categoryId: ctx.categories.hardware.id,
    userId: ctx.users.user.id,
    technicianId: ctx.users.tech.id
  });
});

afterAll(() => sequelize.close());

const postComment = (token, body, id = ticket.id) =>
  request(app).post(`/api/tickets/${id}/comments`).set(bearer(token)).send(body);

describe('POST /api/tickets/:id/comments', () => {
  it('201 pelapor, teknisi, dan admin bisa berkomentar', async () => {
    const byUser = await postComment(ctx.tokens.user, { content: '  Masih error pak  ' });
    expect(byUser.status).toBe(201);
    expect(byUser.body.data).toMatchObject({ content: 'Masih error pak', User: { username: 'User' } });
    expect(byUser.body.data.User).not.toHaveProperty('password');

    expect((await postComment(ctx.tokens.tech, { content: 'Coba restart router' })).status).toBe(201);
    expect((await postComment(ctx.tokens.admin, { content: 'Dipantau' })).status).toBe(201);
  });

  it('400 komentar kosong', async () => {
    const empty = await postComment(ctx.tokens.user, { content: '   ' });
    expect(empty.status).toBe(400);
    expect(empty.body.message).toBe('Comment is required');

    const missing = await postComment(ctx.tokens.user, {});
    expect(missing.status).toBe(400);
  });

  it('400 tiket sudah closed', async () => {
    const closed = await Ticket.create({
      title: 'Selesai',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id,
      status: 'closed'
    });
    const res = await postComment(ctx.tokens.user, { content: 'Halo' }, closed.id);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Cannot comment on a closed ticket');
  });

  it('404 bukan pihak tiket', async () => {
    expect((await postComment(ctx.tokens.user2, { content: 'Ikut' })).status).toBe(404);
    expect((await postComment(ctx.tokens.tech2, { content: 'Ikut' })).status).toBe(404);
  });
});

describe('GET /api/tickets/:id/comments', () => {
  it('200 urut dari yang lama', async () => {
    const res = await request(app).get(`/api/tickets/${ticket.id}/comments`).set(bearer(ctx.tokens.tech));
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.content)).toEqual(['Masih error pak', 'Coba restart router', 'Dipantau']);
  });

  it('404 bukan pihak tiket', async () => {
    const res = await request(app).get(`/api/tickets/${ticket.id}/comments`).set(bearer(ctx.tokens.user2));
    expect(res.status).toBe(404);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Comment, 'findAll').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get(`/api/tickets/${ticket.id}/comments`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('DELETE /api/comments/:id', () => {
  it('403 bukan penulis', async () => {
    const comment = await Comment.findOne({ where: { content: 'Coba restart router' } });
    const res = await request(app).delete(`/api/comments/${comment.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(403);
  });

  it('200 penulis menghapus komentarnya', async () => {
    const comment = await Comment.findOne({ where: { content: 'Masih error pak' } });
    const res = await request(app).delete(`/api/comments/${comment.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(await Comment.findByPk(comment.id)).toBeNull();
  });

  it('200 admin menghapus komentar siapa pun', async () => {
    const comment = await Comment.findOne({ where: { content: 'Coba restart router' } });
    const res = await request(app).delete(`/api/comments/${comment.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);
  });

  it('404 komentar tidak ada', async () => {
    const res = await request(app).delete('/api/comments/9999').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Comment not found');
  });

  it('500 kalau database error', async () => {
    const comment = await Comment.findOne({ where: { content: 'Dipantau' } });
    const spy = jest.spyOn(Comment.prototype, 'destroy').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).delete(`/api/comments/${comment.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

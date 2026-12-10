const request = require('supertest');
const app = require('../src/app');
const { Ticket, TicketLog } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
let userTicket; // milik user, di-assign ke tech
let user2Ticket; // milik user2, belum di-assign

beforeAll(async () => {
  ctx = await seedBase();
  const { users, categories } = ctx;
  const base = { description: 'Deskripsi', categoryId: categories.hardware.id };

  userTicket = await Ticket.create({
    ...base,
    title: 'Laptop mati total',
    priority: 'urgent',
    userId: users.user.id,
    technicianId: users.tech.id
  });
  user2Ticket = await Ticket.create({ ...base, title: 'Printer macet', priority: 'low', userId: users.user2.id });
  await Ticket.create({
    ...base,
    title: 'Outlook error',
    description: 'Email tidak sinkron',
    categoryId: categories.software.id,
    status: 'in_progress',
    userId: users.user.id,
    technicianId: users.tech2.id
  });
});

afterAll(() => sequelize.close());

describe('GET /api/tickets', () => {
  it('user hanya melihat tiketnya sendiri', async () => {
    const res = await request(app).get('/api/tickets').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(res.body.totalItems).toBe(2);
    expect(res.body.data.every((t) => t.reporter.id === ctx.users.user.id)).toBe(true);
    expect(res.body.data[0]).toHaveProperty('Category.name');
  });

  it('technician melihat tiket yang di-assign ke dia', async () => {
    const res = await request(app).get('/api/tickets').set(bearer(ctx.tokens.tech));
    expect(res.body.data.map((t) => t.title)).toEqual(['Laptop mati total']);
  });

  it('admin melihat semua + format pagination', async () => {
    const res = await request(app).get('/api/tickets?limit=2&page=1').set(bearer(ctx.tokens.admin));
    expect(res.body).toMatchObject({ page: 1, totalPages: 2, totalItems: 3 });
    expect(res.body.data).toHaveLength(2);
  });

  it('search di judul & deskripsi (case-insensitive)', async () => {
    const res = await request(app).get('/api/tickets?search=SINKRON').set(bearer(ctx.tokens.admin));
    expect(res.body.data.map((t) => t.title)).toEqual(['Outlook error']);
  });

  it('filter status, priority, categoryId', async () => {
    const byStatus = await request(app).get('/api/tickets?status=in_progress').set(bearer(ctx.tokens.admin));
    expect(byStatus.body.totalItems).toBe(1);

    const byPriority = await request(app).get('/api/tickets?priority=low').set(bearer(ctx.tokens.admin));
    expect(byPriority.body.data[0].title).toBe('Printer macet');

    const byCategory = await request(app)
      .get(`/api/tickets?categoryId=${ctx.categories.software.id}`)
      .set(bearer(ctx.tokens.admin));
    expect(byCategory.body.totalItems).toBe(1);

    const badCategory = await request(app).get('/api/tickets?categoryId=abc').set(bearer(ctx.tokens.admin));
    expect(badCategory.body.totalItems).toBe(0);
  });

  it('admin filter technicianId & unassigned', async () => {
    const byTech = await request(app)
      .get(`/api/tickets?technicianId=${ctx.users.tech2.id}`)
      .set(bearer(ctx.tokens.admin));
    expect(byTech.body.data.map((t) => t.title)).toEqual(['Outlook error']);

    const unassigned = await request(app).get('/api/tickets?technicianId=unassigned').set(bearer(ctx.tokens.admin));
    expect(unassigned.body.data.map((t) => t.title)).toEqual(['Printer macet']);

    const badId = await request(app).get('/api/tickets?technicianId=xyz').set(bearer(ctx.tokens.admin));
    expect(badId.body.totalItems).toBe(0);
  });

  it('filter technicianId diabaikan untuk non-admin', async () => {
    const res = await request(app)
      .get(`/api/tickets?technicianId=${ctx.users.tech2.id}`)
      .set(bearer(ctx.tokens.user));
    expect(res.body.totalItems).toBe(2);
  });

  it('sort priority & oldest', async () => {
    const byPriority = await request(app).get('/api/tickets?sort=priority').set(bearer(ctx.tokens.admin));
    expect(byPriority.body.data[0].priority).toBe('urgent');
    expect(byPriority.body.data.at(-1).priority).toBe('low');

    const oldest = await request(app).get('/api/tickets?sort=oldest').set(bearer(ctx.tokens.admin));
    expect(oldest.body.data[0].title).toBe('Laptop mati total');
  });

  it('400 nilai filter/sort tidak valid', async () => {
    const badStatus = await request(app).get('/api/tickets?status=done').set(bearer(ctx.tokens.admin));
    expect(badStatus.status).toBe(400);
    expect(badStatus.body.message).toMatch(/^status must be one of/);

    const badPriority = await request(app).get('/api/tickets?priority=super').set(bearer(ctx.tokens.admin));
    expect(badPriority.status).toBe(400);

    const badSort = await request(app).get('/api/tickets?sort=random').set(bearer(ctx.tokens.admin));
    expect(badSort.status).toBe(400);
  });

  it('401 tanpa login', async () => {
    const res = await request(app).get('/api/tickets');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/tickets', () => {
  it('201 membuat tiket + log "created"', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user))
      .send({
        title: 'Monitor berkedip',
        description: 'Layar kedip-kedip sejak pagi',
        categoryId: ctx.categories.hardware.id,
        priority: 'high',
        aiSuggestion: { category: 'Hardware', priority: 'high', suggestion: 'Cek kabel HDMI' },
        status: 'closed', // harus diabaikan
        userId: ctx.users.admin.id // harus diabaikan
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: 'Monitor berkedip',
      status: 'open',
      priority: 'high',
      reporter: { id: ctx.users.user.id },
      technician: null,
      aiSuggestion: { suggestion: 'Cek kabel HDMI' }
    });
    expect(res.body.data.TicketLogs).toEqual([expect.objectContaining({ action: 'created', toStatus: 'open' })]);
  });

  it('priority default medium', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user2))
      .send({ title: 'Akun terkunci', description: 'Salah password 3x', categoryId: ctx.categories.software.id });
    expect(res.body.data.priority).toBe('medium');
  });

  it('400 title, description & category kosong', async () => {
    const res = await request(app).post('/api/tickets').set(bearer(ctx.tokens.user)).send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toEqual(
      expect.arrayContaining(['Title is required', 'Description is required', 'Category is required'])
    );
  });

  it('400 kategori tidak ada', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user))
      .send({ title: 'X', description: 'Y', categoryId: 9999 });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Category not found');
  });

  it('400 priority tidak valid', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user))
      .send({ title: 'X', description: 'Y', categoryId: ctx.categories.hardware.id, priority: 'super' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/^Priority must be one of/);
  });

  it('500 transaksi gagal, tidak ada tiket yang tersimpan', async () => {
    const before = await Ticket.count();
    const spy = jest.spyOn(TicketLog, 'create').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user))
      .send({ title: 'X', description: 'Y', categoryId: ctx.categories.hardware.id });
    expect(res.status).toBe(500);
    expect(await Ticket.count()).toBe(before);
    spy.mockRestore();
  });
});

describe('GET /api/tickets/:id', () => {
  it('200 pelapor melihat detail lengkap', async () => {
    const res = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: userTicket.id,
      reporter: { username: 'User' },
      technician: { username: 'Tech' },
      Category: { name: 'Hardware' },
      Comments: [],
      TicketLogs: []
    });
    expect(res.body.data.reporter).not.toHaveProperty('password');
  });

  it('200 teknisi yang di-assign & admin', async () => {
    const tech = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.tech));
    const admin = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.admin));
    expect([tech.status, admin.status]).toEqual([200, 200]);
  });

  it('404 tiket orang lain / teknisi lain', async () => {
    const other = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.user2));
    const otherTech = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.tech2));
    expect([other.status, otherTech.status]).toEqual([404, 404]);
    expect(other.body.message).toBe('Ticket not found');
  });

  it('404 id tidak ada / bukan angka', async () => {
    const missing = await request(app).get('/api/tickets/9999').set(bearer(ctx.tokens.admin));
    const notNumber = await request(app).get('/api/tickets/abc').set(bearer(ctx.tokens.admin));
    expect([missing.status, notNumber.status]).toEqual([404, 404]);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Ticket, 'findByPk');
    spy.mockResolvedValueOnce(userTicket).mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('PUT /api/tickets/:id', () => {
  it('200 pelapor mengedit sebagian field selama open', async () => {
    const res = await request(app)
      .put(`/api/tickets/${userTicket.id}`)
      .set(bearer(ctx.tokens.user))
      .send({ title: 'Laptop mati total (urgent)', status: 'closed' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Laptop mati total (urgent)', status: 'open', description: 'Deskripsi' });
  });

  it('400 judul dikosongkan / kategori tidak ada', async () => {
    const empty = await request(app).put(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.user)).send({ title: '' });
    expect(empty.status).toBe(400);

    const badCat = await request(app)
      .put(`/api/tickets/${userTicket.id}`)
      .set(bearer(ctx.tokens.user))
      .send({ categoryId: 9999 });
    expect(badCat.status).toBe(400);
  });

  it('403 teknisi yang di-assign tidak boleh mengedit isi tiket', async () => {
    const res = await request(app).put(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.tech)).send({ title: 'X' });
    expect(res.status).toBe(403);
  });

  it('404 user lain', async () => {
    const res = await request(app).put(`/api/tickets/${userTicket.id}`).set(bearer(ctx.tokens.user2)).send({ title: 'X' });
    expect(res.status).toBe(404);
  });

  it('403 pelapor tidak bisa edit kalau sudah tidak open, admin tetap bisa', async () => {
    const ticket = await Ticket.create({
      title: 'Sedang dikerjakan',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id,
      status: 'in_progress'
    });
    const byUser = await request(app).put(`/api/tickets/${ticket.id}`).set(bearer(ctx.tokens.user)).send({ title: 'X' });
    expect(byUser.status).toBe(403);
    expect(byUser.body.message).toBe('Ticket can only be edited while status is open');

    const byAdmin = await request(app)
      .put(`/api/tickets/${ticket.id}`)
      .set(bearer(ctx.tokens.admin))
      .send({ priority: 'high' });
    expect(byAdmin.status).toBe(200);
    expect(byAdmin.body.data.priority).toBe('high');
  });
});

describe('DELETE /api/tickets/:id', () => {
  it('403 pelapor tidak bisa hapus tiket yang sudah diproses', async () => {
    const ticket = await Ticket.create({
      title: 'Proses',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id,
      status: 'resolved'
    });
    const res = await request(app).delete(`/api/tickets/${ticket.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Ticket can only be deleted while status is open');

    const byAdmin = await request(app).delete(`/api/tickets/${ticket.id}`).set(bearer(ctx.tokens.admin));
    expect(byAdmin.status).toBe(200);
  });

  it('404 user lain', async () => {
    const res = await request(app).delete(`/api/tickets/${user2Ticket.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(404);
  });

  it('200 pelapor menghapus tiket open miliknya', async () => {
    const res = await request(app).delete(`/api/tickets/${user2Ticket.id}`).set(bearer(ctx.tokens.user2));
    expect(res.status).toBe(200);
    expect(res.body.message).toBe(`Ticket #${user2Ticket.id} deleted`);
    expect(await Ticket.findByPk(user2Ticket.id)).toBeNull();
  });

  it('500 kalau database error', async () => {
    const ticket = await Ticket.create({
      title: 'Hapus',
      description: 'D',
      categoryId: ctx.categories.hardware.id,
      userId: ctx.users.user.id
    });
    const spy = jest.spyOn(Ticket.prototype, 'destroy').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).delete(`/api/tickets/${ticket.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

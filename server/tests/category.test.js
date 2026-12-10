const request = require('supertest');
const app = require('../src/app');
const { Category, Ticket } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;

beforeAll(async () => {
  ctx = await seedBase();
});

afterAll(() => sequelize.close());

describe('GET /api/categories', () => {
  it('200 semua role bisa lihat, urut nama', async () => {
    const res = await request(app).get('/api/categories').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.name)).toEqual(['Hardware', 'Software']);
  });

  it('401 tanpa login', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(401);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Category, 'findAll').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get('/api/categories').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('POST /api/categories', () => {
  it('201 admin membuat kategori', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set(bearer(ctx.tokens.admin))
      .send({ name: 'Network', description: 'Wi-Fi, LAN, VPN' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Network' });
  });

  it('400 nama kosong', async () => {
    const res = await request(app).post('/api/categories').set(bearer(ctx.tokens.admin)).send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Name is required');
  });

  it('400 nama duplikat', async () => {
    const res = await request(app).post('/api/categories').set(bearer(ctx.tokens.admin)).send({ name: 'Hardware' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Category name already exists');
  });

  it('403 bukan admin', async () => {
    const res = await request(app).post('/api/categories').set(bearer(ctx.tokens.tech)).send({ name: 'Printer' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/categories/:id', () => {
  it('200 admin mengubah kategori', async () => {
    const res = await request(app)
      .put(`/api/categories/${ctx.categories.software.id}`)
      .set(bearer(ctx.tokens.admin))
      .send({ name: 'Software & Apps', description: 'Aplikasi kantor' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Software & Apps');
  });

  it('404 kategori tidak ada', async () => {
    const res = await request(app).put('/api/categories/9999').set(bearer(ctx.tokens.admin)).send({ name: 'X' });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Category not found');
  });

  it('404 id bukan angka', async () => {
    const res = await request(app).put('/api/categories/abc').set(bearer(ctx.tokens.admin)).send({ name: 'X' });
    expect(res.status).toBe(404);
  });

  it('403 bukan admin', async () => {
    const res = await request(app)
      .put(`/api/categories/${ctx.categories.software.id}`)
      .set(bearer(ctx.tokens.user))
      .send({ name: 'X' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/categories/:id', () => {
  it('400 kategori masih dipakai tiket', async () => {
    await Ticket.create({
      title: 'Mouse rusak',
      description: 'Klik kiri tidak berfungsi',
      userId: ctx.users.user.id,
      categoryId: ctx.categories.hardware.id
    });
    const res = await request(app).delete(`/api/categories/${ctx.categories.hardware.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Category is still used by 1 ticket(s)');
  });

  it('200 admin menghapus kategori yang tidak dipakai', async () => {
    const res = await request(app).delete(`/api/categories/${ctx.categories.software.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);
    expect(await Category.findByPk(ctx.categories.software.id)).toBeNull();
  });

  it('404 kategori tidak ada', async () => {
    const res = await request(app).delete('/api/categories/9999').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(404);
  });
});

const request = require('supertest');
const app = require('../src/app');
const { Article } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
let published;
let draft;

beforeAll(async () => {
  ctx = await seedBase();
  published = await Article.create({
    title: 'Cara reset password email',
    content: 'Buka portal lalu klik lupa password',
    categoryId: ctx.categories.software.id,
    authorId: ctx.users.tech.id
  });
  draft = await Article.create({
    title: 'Printer lantai 3 offline',
    content: 'Draft',
    categoryId: ctx.categories.hardware.id,
    authorId: ctx.users.tech.id,
    isPublished: false
  });
});

afterAll(() => sequelize.close());

describe('GET /api/articles', () => {
  it('user hanya melihat artikel published', async () => {
    const res = await request(app).get('/api/articles').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.title)).toEqual(['Cara reset password email']);
    expect(res.body.data[0]).toMatchObject({ author: { username: 'Tech' }, Category: { name: 'Software' } });
  });

  it('teknisi & admin melihat draft juga', async () => {
    const res = await request(app).get('/api/articles').set(bearer(ctx.tokens.tech2));
    expect(res.body.totalItems).toBe(2);
  });

  it('search & filter kategori', async () => {
    const bySearch = await request(app).get('/api/articles?search=PORTAL').set(bearer(ctx.tokens.admin));
    expect(bySearch.body.data.map((a) => a.id)).toEqual([published.id]);

    const byCategory = await request(app)
      .get(`/api/articles?categoryId=${ctx.categories.hardware.id}`)
      .set(bearer(ctx.tokens.admin));
    expect(byCategory.body.data.map((a) => a.id)).toEqual([draft.id]);

    const badCategory = await request(app).get('/api/articles?categoryId=x').set(bearer(ctx.tokens.admin));
    expect(badCategory.body.totalItems).toBe(0);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Article, 'findAndCountAll').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get('/api/articles').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('GET /api/articles/:id', () => {
  it('200 detail published', async () => {
    const res = await request(app).get(`/api/articles/${published.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Cara reset password email');
  });

  it('404 user membuka draft, teknisi boleh', async () => {
    const byUser = await request(app).get(`/api/articles/${draft.id}`).set(bearer(ctx.tokens.user));
    expect(byUser.status).toBe(404);
    const byTech = await request(app).get(`/api/articles/${draft.id}`).set(bearer(ctx.tokens.tech2));
    expect(byTech.status).toBe(200);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Article, 'findByPk');
    spy.mockResolvedValueOnce(published).mockRejectedValueOnce(new Error('db'));
    const res = await request(app).get(`/api/articles/${published.id}`).set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('POST /api/articles', () => {
  it('201 teknisi menulis artikel', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(bearer(ctx.tokens.tech2))
      .send({ title: 'VPN error 809', content: 'Matikan firewall pihak ketiga', categoryId: ctx.categories.software.id });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ isPublished: true, author: { username: 'Tech2' } });
  });

  it('201 tanpa kategori boleh', async () => {
    const res = await request(app)
      .post('/api/articles')
      .set(bearer(ctx.tokens.admin))
      .send({ title: 'Kebijakan password', content: 'Minimal 12 karakter', categoryId: null });
    expect(res.status).toBe(201);
    expect(res.body.data.Category).toBeNull();
  });

  it('400 field kosong / kategori tidak ada', async () => {
    const empty = await request(app).post('/api/articles').set(bearer(ctx.tokens.tech)).send({});
    expect(empty.status).toBe(400);
    expect(empty.body.errors.map((e) => e.message)).toEqual(
      expect.arrayContaining(['Title is required', 'Content is required'])
    );

    const badCat = await request(app)
      .post('/api/articles')
      .set(bearer(ctx.tokens.tech))
      .send({ title: 'X', content: 'Y', categoryId: 9999 });
    expect(badCat.status).toBe(400);
    expect(badCat.body.message).toBe('Category not found');
  });

  it('403 user biasa', async () => {
    const res = await request(app).post('/api/articles').set(bearer(ctx.tokens.user)).send({ title: 'X', content: 'Y' });
    expect(res.status).toBe(403);
  });
});

describe('PUT & DELETE /api/articles/:id', () => {
  it('200 penulis mempublikasikan draft', async () => {
    const res = await request(app)
      .put(`/api/articles/${draft.id}`)
      .set(bearer(ctx.tokens.tech))
      .send({ isPublished: true, content: 'Restart spooler' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ isPublished: true, content: 'Restart spooler', title: 'Printer lantai 3 offline' });
  });

  it('400 kategori tidak ada', async () => {
    const res = await request(app).put(`/api/articles/${draft.id}`).set(bearer(ctx.tokens.tech)).send({ categoryId: 9999 });
    expect(res.status).toBe(400);
  });

  it('403 teknisi lain tidak boleh edit/hapus', async () => {
    const put = await request(app).put(`/api/articles/${published.id}`).set(bearer(ctx.tokens.tech2)).send({ title: 'X' });
    const del = await request(app).delete(`/api/articles/${published.id}`).set(bearer(ctx.tokens.tech2));
    expect([put.status, del.status]).toEqual([403, 403]);
  });

  it('200 admin menghapus artikel siapa pun', async () => {
    const res = await request(app).delete(`/api/articles/${published.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(200);
    expect(await Article.findByPk(published.id)).toBeNull();
  });

  it('404 artikel tidak ada', async () => {
    const res = await request(app).delete('/api/articles/9999').set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Article not found');
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(Article.prototype, 'destroy').mockRejectedValueOnce(new Error('db'));
    const res = await request(app).delete(`/api/articles/${draft.id}`).set(bearer(ctx.tokens.admin));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

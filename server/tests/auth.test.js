const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');
const { signToken } = require('../src/utils/jwt');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;

beforeAll(async () => {
  ctx = await seedBase();
});

afterAll(() => sequelize.close());

describe('POST /api/auth/register', () => {
  it('201 register sebagai user biasa walau mengirim role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'Budi', email: 'Budi@Mail.com', password: 'secret123', role: 'admin', department: 'Finance' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ username: 'Budi', email: 'budi@mail.com', role: 'user', department: 'Finance' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('400 email sudah terdaftar', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'Lagi', email: 'user@mail.com', password: 'secret123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Email already registered');
  });

  it('400 field kosong', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['username', 'email', 'password']));
  });

  it('400 format email & password pendek', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'X', email: 'bukan-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toEqual(
      expect.arrayContaining(['Invalid email format', 'Password must be at least 6 characters'])
    );
  });

  it('400 body JSON rusak', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"username":');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid JSON body');
  });
});

describe('POST /api/auth/login', () => {
  it('200 login (email tidak case-sensitive)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'USER@mail.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('access_token');
    expect(res.body.user).toMatchObject({ email: 'user@mail.com', role: 'user' });
  });

  it('400 tanpa email', async () => {
    const res = await request(app).post('/api/auth/login').send({ password: 'secret123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Email is required');
  });

  it('400 tanpa password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'user@mail.com' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Password is required');
  });

  it('401 password salah', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'user@mail.com', password: 'salah123' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('401 email tidak terdaftar', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nope@mail.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(User, 'findOne').mockRejectedValueOnce(new Error('db down'));
    const res = await request(app).post('/api/auth/login').send({ email: 'user@mail.com', password: 'secret123' });
    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Internal Server Error');
    spy.mockRestore();
  });
});

describe('GET /api/auth/me', () => {
  it('200 profil user login', async () => {
    const res = await request(app).get('/api/auth/me').set(bearer(ctx.tokens.tech));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'tech@mail.com', role: 'technician' });
  });

  it('401 tanpa token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Please login first');
  });

  it('401 token tidak valid', async () => {
    const res = await request(app).get('/api/auth/me').set(bearer('token-ngasal'));
    expect(res.status).toBe(401);
  });

  it('401 user sudah tidak ada', async () => {
    const res = await request(app).get('/api/auth/me').set(bearer(signToken({ id: 99999 })));
    expect(res.status).toBe(401);
  });

  it('500 kalau database error', async () => {
    const spy = jest.spyOn(User, 'findByPk');
    spy.mockResolvedValueOnce(ctx.users.user).mockRejectedValueOnce(new Error('db down'));
    const res = await request(app).get('/api/auth/me').set(bearer(ctx.tokens.user));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe('Lain-lain', () => {
  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('404 endpoint tidak ada', async () => {
    const res = await request(app).get('/api/nggak-ada');
    expect(res.status).toBe(404);
  });

  it('CORS preflight dari origin yang diizinkan', async () => {
    const res = await request(app).options('/api/auth/login').set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('CORS origin asing tidak diberi header', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://evil.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

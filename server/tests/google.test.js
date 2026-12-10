const request = require('supertest');

jest.mock('../src/services/googleService');
const { verifyGoogleToken } = require('../src/services/googleService');
const app = require('../src/app');
const { User } = require('../src/models');
const { seedBase, sequelize } = require('./helpers');

beforeAll(async () => {
  await seedBase();
});

afterAll(() => sequelize.close());

const googleLogin = (body) => request(app).post('/api/auth/google').send(body);

describe('POST /api/auth/google', () => {
  it('200 membuat akun baru (role user) dari akun Google', async () => {
    verifyGoogleToken.mockResolvedValueOnce({
      email: 'Siti@Kantor.com',
      email_verified: true,
      name: 'Siti',
      picture: 'https://img/siti.png'
    });
    const res = await googleLogin({ googleToken: 'valid' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('access_token');
    expect(res.body.user).toMatchObject({
      email: 'siti@kantor.com',
      username: 'Siti',
      role: 'user',
      avatarUrl: 'https://img/siti.png'
    });
    expect(verifyGoogleToken).toHaveBeenCalledWith('valid');
  });

  it('200 login ke akun yang sudah ada tanpa membuat duplikat', async () => {
    verifyGoogleToken.mockResolvedValueOnce({ email: 'tech@mail.com', email_verified: true });
    const before = await User.count();
    const res = await googleLogin({ googleToken: 'valid' });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'tech@mail.com', role: 'technician' });
    expect(await User.count()).toBe(before);
  });

  it('username dari email kalau Google tidak memberi nama', async () => {
    verifyGoogleToken.mockResolvedValueOnce({ email: 'andi@kantor.com', email_verified: true });
    const res = await googleLogin({ googleToken: 'valid' });
    expect(res.body.user.username).toBe('andi');
  });

  it('400 tanpa googleToken', async () => {
    const res = await googleLogin({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Google token is required');
  });

  it('401 token tidak valid', async () => {
    verifyGoogleToken.mockRejectedValueOnce(new Error('Wrong recipient'));
    const res = await googleLogin({ googleToken: 'palsu' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid Google token');
  });

  it('401 email belum terverifikasi', async () => {
    verifyGoogleToken.mockResolvedValueOnce({ email: 'x@kantor.com', email_verified: false });
    const res = await googleLogin({ googleToken: 'valid' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Google email is not verified');
  });
});

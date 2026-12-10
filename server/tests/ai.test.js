const request = require('supertest');

jest.mock('../src/services/geminiService');
const { generateJSON } = require('../src/services/geminiService');
const app = require('../src/app');
const { Article } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
let vpnArticle;

beforeAll(async () => {
  ctx = await seedBase();
  vpnArticle = await Article.create({ title: 'VPN error 809', content: 'Langkah...', authorId: ctx.users.tech.id });
  await Article.create({ title: 'Draft rahasia', content: '...', authorId: ctx.users.tech.id, isPublished: false });
});

afterAll(() => sequelize.close());

beforeEach(() => generateJSON.mockReset());

const triage = (body, token = ctx.tokens.user) => request(app).post('/api/ai/triage').set(bearer(token)).send(body);

describe('POST /api/ai/triage', () => {
  it('200 saran kategori, prioritas, solusi, artikel terkait', async () => {
    generateJSON.mockResolvedValueOnce({
      category: 'software',
      priority: 'high',
      suggestion: '  1. Restart VPN client\n2. Cek koneksi  ',
      relatedArticleIds: [vpnArticle.id, '9999']
    });

    const res = await triage({ title: 'VPN gagal', description: 'Error 809 saat konek VPN dari rumah' });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      categoryId: ctx.categories.software.id,
      categoryName: 'Software',
      priority: 'high',
      suggestion: '1. Restart VPN client\n2. Cek koneksi',
      relatedArticles: [{ id: vpnArticle.id, title: 'VPN error 809' }]
    });

    const prompt = generateJSON.mock.calls[0][0];
    expect(prompt).toContain('Hardware, Software');
    expect(prompt).toContain(`${vpnArticle.id}: VPN error 809`);
    expect(prompt).not.toContain('Draft rahasia');
    expect(prompt).toContain('Error 809 saat konek VPN dari rumah');
  });

  it('jawaban AI yang aneh dinormalisasi', async () => {
    generateJSON.mockResolvedValueOnce({ category: 'Alien', priority: 'super', suggestion: 42, relatedArticleIds: 'x' });
    const res = await triage({ description: 'Komputer bunyi aneh' });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      categoryId: null,
      categoryName: null,
      priority: 'medium',
      suggestion: '',
      relatedArticles: []
    });
    expect(generateJSON.mock.calls[0][0]).toContain('Judul: -');
  });

  it('prompt tetap jalan walau belum ada artikel', async () => {
    await Article.destroy({ where: {} });
    generateJSON.mockResolvedValueOnce({ category: 'Hardware', priority: 'low' });
    const res = await triage({ description: 'Mouse agak seret' });
    expect(res.status).toBe(200);
    expect(generateJSON.mock.calls[0][0]).toContain('(id: judul):\n-');
  });

  it('400 deskripsi kosong', async () => {
    for (const body of [{}, { description: '   ' }, { description: 123 }]) {
      const res = await triage(body);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Description is required');
    }
    expect(generateJSON).not.toHaveBeenCalled();
  });

  it('503 AI gagal / JSON rusak', async () => {
    generateJSON.mockRejectedValueOnce(new SyntaxError('Unexpected token'));
    const res = await triage({ description: 'Printer offline' });
    expect(res.status).toBe(503);
    expect(res.body.message).toBe('AI assistant is unavailable, please fill the form manually');
  });

  it('401 tanpa login', async () => {
    const res = await request(app).post('/api/ai/triage').send({ description: 'x' });
    expect(res.status).toBe(401);
  });
});

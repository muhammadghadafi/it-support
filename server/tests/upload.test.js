const request = require('supertest');

jest.mock('../src/services/cloudinaryService');
const { uploadImage } = require('../src/services/cloudinaryService');
const app = require('../src/app');
const { Ticket } = require('../src/models');
const { seedBase, bearer, sequelize } = require('./helpers');

let ctx;
const png = Buffer.from('89504e470d0a1a0a', 'hex');

beforeAll(async () => {
  ctx = await seedBase();
});

afterAll(() => sequelize.close());

beforeEach(() => uploadImage.mockReset());

const createWithFile = (fields, file = png, filename = 'error.png', contentType = 'image/png') => {
  const req = request(app).post('/api/tickets').set(bearer(ctx.tokens.user));
  Object.entries(fields).forEach(([key, value]) => req.field(key, value));
  return file ? req.attach('attachment', file, { filename, contentType }) : req;
};

const validFields = () => ({
  title: 'Blue screen',
  description: 'Muncul BSOD saat buka Excel',
  categoryId: String(ctx.categories.hardware.id)
});

describe('Upload lampiran tiket', () => {
  it('201 multipart + screenshot → attachmentUrl dari Cloudinary, aiSuggestion string di-parse', async () => {
    uploadImage.mockResolvedValueOnce('https://res.cloudinary.com/demo/error.png');
    const res = await createWithFile({
      ...validFields(),
      priority: 'high',
      aiSuggestion: JSON.stringify({ category: 'Hardware', priority: 'high', suggestion: 'Update driver' })
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      attachmentUrl: 'https://res.cloudinary.com/demo/error.png',
      priority: 'high',
      aiSuggestion: { suggestion: 'Update driver' }
    });
    expect(uploadImage).toHaveBeenCalledWith(expect.objectContaining({ mimetype: 'image/png', buffer: expect.any(Buffer) }));
  });

  it('aiSuggestion yang bukan JSON objek diabaikan', async () => {
    const notJson = await createWithFile({ ...validFields(), aiSuggestion: 'bukan json' }, null);
    expect(notJson.status).toBe(201);
    expect(notJson.body.data.aiSuggestion).toBeNull();

    const primitive = await createWithFile({ ...validFields(), aiSuggestion: '123' }, null);
    expect(primitive.body.data.aiSuggestion).toBeNull();
  });

  it('400 validasi gagal → file tidak diupload', async () => {
    const res = await createWithFile({ categoryId: String(ctx.categories.hardware.id) });
    expect(res.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('400 bukan gambar', async () => {
    const res = await createWithFile(validFields(), Buffer.from('hello'), 'notes.txt', 'text/plain');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Attachment must be an image (png, jpg, webp)');
  });

  it('400 lebih dari 2MB', async () => {
    const big = Buffer.alloc(2 * 1024 * 1024 + 1);
    const res = await createWithFile(validFields(), big, 'big.png');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Attachment must be at most 2MB');
  });

  it('400 field file tidak dikenal', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set(bearer(ctx.tokens.user))
      .attach('foto', png, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid file upload');
  });

  it('503 Cloudinary gagal, tiket tidak tersimpan', async () => {
    uploadImage.mockRejectedValueOnce(new Error('cloudinary down'));
    const before = await Ticket.count();
    const res = await createWithFile(validFields());
    expect(res.status).toBe(503);
    expect(res.body.message).toBe('Failed to upload attachment, please try again');
    expect(await Ticket.count()).toBe(before);
  });

  it('200 PUT mengganti lampiran', async () => {
    const ticket = await Ticket.create({ ...validFields(), userId: ctx.users.user.id });
    uploadImage.mockResolvedValueOnce('https://res.cloudinary.com/demo/new.png');

    const res = await request(app)
      .put(`/api/tickets/${ticket.id}`)
      .set(bearer(ctx.tokens.user))
      .field('title', 'Blue screen lagi')
      .attach('attachment', png, { filename: 'new.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Blue screen lagi', attachmentUrl: 'https://res.cloudinary.com/demo/new.png' });
  });
});

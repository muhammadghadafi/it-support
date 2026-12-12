// Unit test service: library pihak ketiga di-mock, tidak ada panggilan jaringan

jest.mock('@google/genai', () => {
  const generateContent = jest.fn();
  return { GoogleGenAI: jest.fn(() => ({ models: { generateContent } })), __generateContent: generateContent };
});
jest.mock('cloudinary', () => {
  const upload = jest.fn();
  return { v2: { config: jest.fn(), uploader: { upload } }, __upload: upload };
});
jest.mock('google-auth-library', () => {
  const verifyIdToken = jest.fn();
  return { OAuth2Client: jest.fn(() => ({ verifyIdToken })), __verifyIdToken: verifyIdToken };
});

const genai = require('@google/genai');
const cloudinary = require('cloudinary');
const googleAuth = require('google-auth-library');

describe('geminiService.generateJSON', () => {
  const ORIGINAL = { ...process.env };
  afterEach(() => {
    process.env = { ...ORIGINAL };
  });

  it('error kalau GEMINI_API_KEY belum diisi', async () => {
    delete process.env.GEMINI_API_KEY;
    const { generateJSON } = require('../src/services/geminiService');
    await expect(generateJSON('halo')).rejects.toThrow('GEMINI_API_KEY is not set');
  });

  it('memanggil model dengan mode JSON lalu parse hasilnya', async () => {
    process.env.GEMINI_API_KEY = 'key';
    process.env.GEMINI_MODEL = 'gemini-test';
    const { generateJSON } = require('../src/services/geminiService');
    genai.__generateContent.mockResolvedValue({ text: '{"priority":"high"}' });

    await expect(generateJSON('prompt')).resolves.toEqual({ priority: 'high' });
    expect(genai.__generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-test',
        contents: 'prompt',
        config: expect.objectContaining({ responseMimeType: 'application/json' })
      })
    );

    delete process.env.GEMINI_MODEL;
    await generateJSON('lagi');
    expect(genai.__generateContent).toHaveBeenLastCalledWith(expect.objectContaining({ model: 'gemini-3.5-flash-lite' }));
    expect(genai.GoogleGenAI).toHaveBeenCalledTimes(1); // client dibuat sekali saja
  });
});

describe('cloudinaryService.uploadImage', () => {
  it('mengirim data URI dan mengembalikan secure_url', async () => {
    const { uploadImage } = require('../src/services/cloudinaryService');
    cloudinary.__upload.mockResolvedValue({ secure_url: 'https://cdn/x.png' });

    const url = await uploadImage({ mimetype: 'image/png', buffer: Buffer.from('abc') });
    expect(url).toBe('https://cdn/x.png');
    expect(cloudinary.__upload).toHaveBeenCalledWith(
      `data:image/png;base64,${Buffer.from('abc').toString('base64')}`,
      expect.objectContaining({ folder: 'it-support/tickets' })
    );
  });
});

describe('googleService.verifyGoogleToken', () => {
  it('verifikasi token dengan audience GOOGLE_CLIENT_ID', async () => {
    process.env.GOOGLE_CLIENT_ID = 'client-id';
    const { verifyGoogleToken } = require('../src/services/googleService');
    googleAuth.__verifyIdToken.mockResolvedValue({ getPayload: () => ({ email: 'a@b.com' }) });

    await expect(verifyGoogleToken('id-token')).resolves.toEqual({ email: 'a@b.com' });
    expect(googleAuth.__verifyIdToken).toHaveBeenCalledWith({ idToken: 'id-token', audience: 'client-id' });
  });
});

const { GoogleGenAI } = require('@google/genai');

let ai;

// Minta jawaban JSON dari Gemini lalu parse; lempar error kalau gagal
async function generateJSON(prompt) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: prompt,
    config: { responseMimeType: 'application/json', temperature: 0.2 }
  });
  return JSON.parse(response.text);
}

module.exports = { generateJSON };

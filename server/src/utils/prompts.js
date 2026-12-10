function triagePrompt({ title, description, categories, articles }) {
  return `Kamu adalah asisten IT helpdesk kantor. Analisis laporan masalah berikut.

Kategori yang tersedia: ${categories.map((c) => c.name).join(', ')}
Prioritas yang tersedia: low, medium, high, urgent
- urgent: pekerjaan banyak orang berhenti total / masalah keamanan
- high: satu orang tidak bisa bekerja sama sekali
- medium: mengganggu tapi masih ada jalan lain
- low: pertanyaan atau permintaan kecil
Artikel knowledge base (id: judul):
${articles.map((a) => `${a.id}: ${a.title}`).join('\n') || '-'}

Laporan:
Judul: ${title || '-'}
Deskripsi: ${description}

Balas HANYA JSON dengan bentuk:
{"category": "<salah satu kategori di atas>", "priority": "<low|medium|high|urgent>", "suggestion": "<3-5 langkah troubleshooting singkat yang bisa dicoba karyawan sendiri, pisahkan dengan baris baru>", "relatedArticleIds": [<id artikel yang relevan, maksimal 3, boleh kosong>]}
Gunakan bahasa yang sama dengan laporan.`;
}

module.exports = { triagePrompt };

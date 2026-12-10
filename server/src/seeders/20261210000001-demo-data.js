'use strict';
const { hash } = require('../utils/bcrypt');

const DEMO_PASSWORD = 'password123';
const HOUR = 3600 * 1000;
const ago = (hours) => new Date(Date.now() - hours * HOUR);

const CATEGORIES = [
  ['Hardware', 'Laptop, PC, monitor, keyboard, mouse'],
  ['Software', 'Aplikasi kantor, instalasi, lisensi, error program'],
  ['Network', 'Wi-Fi, LAN, VPN, internet lambat'],
  ['Account & Access', 'Login, reset password, hak akses folder/aplikasi'],
  ['Printer', 'Printer, scanner, mesin fotokopi'],
  ['Email', 'Outlook, sinkronisasi, spam, kapasitas mailbox']
];

const USERS = [
  ['Admin IT', 'admin@helpdesk.test', 'admin', 'IT'],
  ['Rudi (Teknisi)', 'tech1@helpdesk.test', 'technician', 'IT'],
  ['Maya (Teknisi)', 'tech2@helpdesk.test', 'technician', 'IT'],
  ['Andi Pratama', 'user1@helpdesk.test', 'user', 'Finance'],
  ['Sari Wulandari', 'user2@helpdesk.test', 'user', 'Marketing']
];

const ARTICLES = [
  ['Cara reset password akun kantor', 'Account & Access', '1. Buka **portal.kantor.local**\n2. Klik *Lupa password*\n3. Masukkan email kantor, cek kode OTP di HP\n4. Buat password baru minimal 12 karakter'],
  ['VPN tidak bisa konek (error 809)', 'Network', '1. Pastikan internet rumah normal\n2. Matikan sementara firewall/antivirus pihak ketiga\n3. Restart aplikasi VPN\n4. Kalau masih gagal, buat tiket kategori **Network**'],
  ['Printer lantai 3 offline', 'Printer', '1. Cek printer menyala & tidak ada kertas macet\n2. Di Windows: *Settings → Printers* → hapus lalu tambah ulang `PRN-LT3`\n3. Restart layanan **Print Spooler**'],
  ['Outlook tidak sinkron', 'Email', '1. Cek status koneksi di pojok kanan bawah Outlook\n2. *File → Account Settings → Repair*\n3. Hapus email besar kalau mailbox hampir penuh'],
  ['Laptop terasa lambat', 'Hardware', '1. Restart laptop (jangan hanya sleep)\n2. Tutup aplikasi di *Task Manager* yang memakai CPU/RAM tinggi\n3. Pastikan sisa disk C: minimal 15%\n4. Jalankan Windows Update'],
  ['Wi-Fi kantor sering putus', 'Network', '1. Pilih jaringan **KANTOR-5G**, bukan yang 2.4G\n2. *Forget network* lalu sambungkan ulang\n3. Update driver Wi-Fi dari Software Center']
];

// [judul, deskripsi, kategori, prioritas, status, pelapor, teknisi, umur (jam), lama dikerjakan (jam)]
const TICKETS = [
  ['Laptop tidak mau menyala', 'Laptop Dell saya mati total sejak pagi, sudah dicas semalaman tapi lampu indikator tidak menyala.', 'Hardware', 'urgent', 'in_progress', 'user1', 'tech1', 5, null],
  ['Tidak bisa login ke SAP', 'Muncul pesan "user locked" saat login SAP. Padahal password tidak diganti.', 'Account & Access', 'high', 'resolved', 'user1', 'tech2', 30, 3],
  ['Printer lantai 3 tidak bisa print', 'Dokumen masuk antrean tapi tidak keluar. Status printer offline.', 'Printer', 'medium', 'closed', 'user2', 'tech1', 72, 2],
  ['VPN error 809 dari rumah', 'Saat WFH, VPN gagal konek dengan error 809. Kemarin masih normal.', 'Network', 'high', 'open', 'user2', null, 2, null],
  ['Minta instal Adobe Acrobat', 'Butuh Adobe Acrobat Pro untuk edit dokumen kontrak.', 'Software', 'low', 'open', 'user1', 'tech2', 20, null],
  ['Outlook tidak menerima email', 'Sejak kemarin sore tidak ada email masuk, padahal rekan bilang sudah kirim.', 'Email', 'high', 'in_progress', 'user2', 'tech2', 10, null],
  ['Monitor kedua berkedip', 'Monitor eksternal sering berkedip dan kadang mati sendiri.', 'Hardware', 'medium', 'resolved', 'user2', 'tech1', 50, 6],
  ['Wi-Fi meeting room lantai 5 lemot', 'Saat meeting online video sering patah-patah. Hanya di ruang meeting lantai 5.', 'Network', 'medium', 'closed', 'user1', 'tech1', 140, 20],
  ['Akses folder Finance ditolak', 'Tidak bisa membuka \\\\fileserver\\finance, muncul access denied.', 'Account & Access', 'high', 'closed', 'user1', 'tech2', 100, 1],
  ['Excel sering not responding', 'File Excel besar (laporan bulanan) membuat Excel hang.', 'Software', 'medium', 'in_progress', 'user1', 'tech1', 26, null],
  ['Keyboard beberapa tombol mati', 'Tombol E dan R tidak berfungsi.', 'Hardware', 'low', 'open', 'user2', null, 8, null],
  ['Email terkena spam massal', 'Puluhan email phishing masuk atas nama direktur.', 'Email', 'urgent', 'resolved', 'user2', 'tech2', 60, 4],
  ['Scanner tidak terdeteksi', 'Scanner Canon di meja resepsionis tidak muncul di komputer.', 'Printer', 'low', 'closed', 'user2', 'tech1', 160, 30],
  ['Zoom tidak ada suara', 'Saat meeting Zoom, peserta lain tidak bisa mendengar saya.', 'Software', 'medium', 'resolved', 'user1', 'tech2', 44, 2],
  ['Laptop baru untuk karyawan magang', 'Mohon disiapkan 1 laptop untuk anak magang yang mulai Senin.', 'Hardware', 'low', 'open', 'user1', null, 1, null]
];

const COMMENTS = {
  'Laptop tidak mau menyala': [
    ['tech1', 'Sudah coba tahan tombol power 30 detik tanpa charger?'],
    ['user1', 'Sudah, tetap tidak menyala.'],
    ['tech1', 'Oke, saya ambil laptopnya ke meja IT untuk dicek adaptor & baterai.']
  ],
  'Outlook tidak menerima email': [
    ['tech2', 'Mailbox Anda sudah 99% penuh, saya bantu arsipkan email lama ya.']
  ],
  'Tidak bisa login ke SAP': [
    ['tech2', 'Akun sudah saya unlock. Silakan coba login lagi.'],
    ['user1', 'Sudah bisa, terima kasih!']
  ]
};

const ids = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r.id]));

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const categories = await queryInterface.bulkInsert(
      'Categories',
      CATEGORIES.map(([name, description]) => ({ name, description, createdAt: now, updatedAt: now })),
      { returning: ['id', 'name'] }
    );
    const users = await queryInterface.bulkInsert(
      'Users',
      USERS.map(([username, email, role, department]) => ({
        username,
        email,
        role,
        department,
        password: hash(DEMO_PASSWORD), // bulkInsert tidak menjalankan hook model
        createdAt: now,
        updatedAt: now
      })),
      { returning: ['id', 'email'] }
    );
    const categoryId = ids(categories, 'name');
    const userId = Object.fromEntries(users.map((u) => [u.email.split('@')[0], u.id]));

    await queryInterface.bulkInsert(
      'Articles',
      ARTICLES.map(([title, category, content], i) => ({
        title,
        content,
        categoryId: categoryId[category],
        authorId: i % 2 ? userId.tech2 : userId.tech1,
        isPublished: true,
        createdAt: ago(200 - i),
        updatedAt: ago(200 - i)
      }))
    );

    const tickets = await queryInterface.bulkInsert(
      'Tickets',
      TICKETS.map(([title, description, category, priority, status, reporter, tech, age, workHours]) => {
        const done = ['resolved', 'closed'].includes(status);
        return {
          title,
          description,
          categoryId: categoryId[category],
          priority,
          status,
          userId: userId[reporter],
          technicianId: tech ? userId[tech] : null,
          resolvedAt: done ? ago(age - workHours) : null,
          closedAt: status === 'closed' ? ago(age - workHours - 1) : null,
          createdAt: ago(age),
          updatedAt: ago(done ? age - workHours : age)
        };
      }),
      { returning: ['id', 'title'] }
    );
    const ticketId = ids(tickets, 'title');

    // Riwayat status dibuat sesuai status akhir tiap tiket
    const logs = [];
    TICKETS.forEach(([title, , , , status, reporter, tech, age, workHours]) => {
      const id = ticketId[title];
      const log = (action, actor, hoursAgo, fromStatus = null, toStatus = null, note = null) =>
        logs.push({ ticketId: id, actorId: userId[actor], action, fromStatus, toStatus, note, createdAt: ago(hoursAgo) });

      log('created', reporter, age, null, 'open');
      if (tech) log('assigned', 'admin', age - 0.2, null, null, `Assigned to ${USERS.find((u) => u[1].startsWith(tech))[0]}`);
      if (['in_progress', 'resolved', 'closed'].includes(status)) log('status_changed', tech, age - 0.5, 'open', 'in_progress');
      if (['resolved', 'closed'].includes(status)) log('status_changed', tech, age - workHours, 'in_progress', 'resolved');
      if (status === 'closed') log('status_changed', reporter, age - workHours - 1, 'resolved', 'closed');
    });
    await queryInterface.bulkInsert('TicketLogs', logs);

    const comments = Object.entries(COMMENTS).flatMap(([title, items]) =>
      items.map(([author, content], i) => ({
        ticketId: ticketId[title],
        userId: userId[author],
        content,
        createdAt: ago(1 - i * 0.1),
        updatedAt: ago(1 - i * 0.1)
      }))
    );
    await queryInterface.bulkInsert('Comments', comments);
  },

  async down(queryInterface) {
    for (const table of ['Comments', 'TicketLogs', 'Tickets', 'Articles', 'Users', 'Categories']) {
      await queryInterface.bulkDelete(table, null, { truncate: true, cascade: true, restartIdentity: true });
    }
  }
};

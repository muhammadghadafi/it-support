# PLAN: IT Support Helpdesk

> Aplikasi helpdesk kantor yang membantu karyawan melaporkan masalah IT, teknisi menanganinya sampai selesai, dan admin memantau semuanya. Ada AI triage yang menyarankan kategori, prioritas, dan solusi awal.

## Tujuan & syarat

- Tujuan: **portofolio**
- Deadline: > 2 minggu (santai), jadi Tingkat 1 + Tingkat 2 + fitur wow bisa masuk semua
- Stack: Node.js + Express + Sequelize/PostgreSQL · React + Vite + Zustand + Tailwind

Checklist standar (dicentang saat selesai):

- [x] Auth register/login/logout, hash password, JWT
- [x] Google login
- [x] ≥ 3 entitas berelasi, Ticket full CRUD
- [x] Authorization per role & kepemilikan
- [x] Validasi input + pesan error jelas (server & client)
- [x] List tiket: search + filter + sort + pagination
- [x] UI responsif + state loading / error / kosong
- [x] 3 role: user, technician, admin
- [x] Alur status tiket + riwayat (timeline)
- [x] Dashboard ringkasan (angka + grafik)
- [x] Zustand (+ devtools) untuk state global
- [ ] **Wow 1:** AI triage (Gemini). Kode + test (di-mock) selesai; tinggal dicoba dengan `GEMINI_API_KEY` asli
- [x] **Wow 2:** Realtime komentar, status & notifikasi (Socket.IO)
- [ ] Upload screenshot ke Cloudinary. Kode + test (di-mock) selesai; tinggal dicoba dengan akun Cloudinary asli
- [x] Knowledge base / FAQ
- [x] Seeder data master + akun demo + tiket contoh
- [x] Test server, coverage ≥ 90%
- [x] README (fitur, screenshot, cara run, env) + dokumentasi API
- [ ] Deploy: Vercel (client) + Render/Railway (API + DB)

## Role

| Role | Bisa apa |
|---|---|
| `user` (karyawan) | Buat tiket (pakai saran AI), lihat & edit tiket sendiri selama masih `open`, komentar, close/reopen tiket sendiri setelah `resolved`, baca knowledge base |
| `technician` | Lihat tiket yang ditugaskan ke dia, ubah status `open → in_progress → resolved`, komentar, tulis & edit artikel KB miliknya, dashboard pribadi |
| `admin` | Semua yang di atas untuk semua tiket, assign tiket ke teknisi, close paksa, hapus tiket, kelola user (ubah role) & kategori, dashboard global |

Register biasa dan Google login selalu menghasilkan role `user`. Akun teknisi dan admin dibuat lewat seeder, atau admin yang mengubah role-nya.

## Entitas & relasi

```mermaid
erDiagram
  User ||--o{ Ticket : "reports (userId)"
  User ||--o{ Ticket : "handles (technicianId)"
  Category ||--o{ Ticket : groups
  Ticket ||--o{ Comment : has
  User ||--o{ Comment : writes
  Ticket ||--o{ TicketLog : history
  User ||--o{ TicketLog : "acts (actorId)"
  Category ||--o{ Article : groups
  User ||--o{ Article : "writes (authorId)"
```

| Entitas | Kolom penting | Milik siapa |
|---|---|---|
| User | username, email (unique), password (hash), role (`user`/`technician`/`admin`), avatarUrl, department | dirinya sendiri; role diubah admin |
| Category | name (unique), description | admin |
| Ticket | title, description, status, priority (`low`/`medium`/`high`/`urgent`), userId, technicianId (nullable), categoryId, attachmentUrl, aiSuggestion (JSONB: `{category, priority, suggestion}`), resolvedAt, closedAt | pelapor (`userId`); assignee boleh ubah status; admin semua |
| Comment | content, ticketId, userId | penulis; admin boleh hapus |
| TicketLog | ticketId, actorId, action (`created`/`assigned`/`status_changed`), fromStatus, toStatus, note | sistem (otomatis, read-only) |
| Article | title, content (markdown), categoryId, authorId, isPublished | penulis (technician/admin); admin semua |

## Alur status

```
open ──(teknisi mulai)──> in_progress ──(teknisi selesai)──> resolved ──(pelapor/admin)──> closed
                                ^                                │
                                └──────(pelapor/admin reopen)────┘
```

| Transisi | Siapa yang boleh |
|---|---|
| `open → in_progress` | teknisi yang di-assign, admin (tiket harus sudah punya teknisi) |
| `in_progress → resolved` | teknisi yang di-assign, admin; `resolvedAt` diisi |
| `resolved → closed` | pelapor, admin; `closedAt` diisi |
| `resolved → in_progress` (reopen) | pelapor, admin |
| `open / in_progress → closed` (close paksa) | admin saja |

Setiap transisi dan assign otomatis mencatat TicketLog. Transisi lain ditolak dengan 400 `InvalidStatus`.

## Endpoint

Prefix semua endpoint: `/api`. Format list: `{ data, page, totalPages, totalItems }`.

### Auth

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| POST | /auth/register | - | publik | role selalu `user` |
| POST | /auth/login | - | publik | `{ access_token, user }` |
| POST | /auth/google | - | publik | body `{ googleToken }`; findOrCreate |
| GET | /auth/me | ✓ | semua | profil user login |

### Tickets

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| GET | /tickets | ✓ | semua | otomatis dibatasi per role (user: miliknya, technician: assigned ke dia, admin: semua). Query: `search`, `status`, `priority`, `categoryId`, `technicianId` (admin), `sort` (`newest`/`oldest`/`priority`), `page`, `limit` |
| POST | /tickets | ✓ | semua | `multipart/form-data`, field `attachment` opsional (png/jpg/webp, ≤ 2MB) → Cloudinary. `aiSuggestion` boleh dikirim dari hasil triage |
| GET | /tickets/:id | ✓ | pelapor / assignee / admin | include User, Technician, Category, Comments, TicketLogs |
| PUT | /tickets/:id | ✓ | pelapor (status `open`) / admin | edit title, description, category, priority, ganti attachment |
| DELETE | /tickets/:id | ✓ | pelapor (status `open`) / admin | |
| PATCH | /tickets/:id/assign | ✓ | admin | body `{ technicianId }`; target harus role technician |
| PATCH | /tickets/:id/status | ✓ | sesuai tabel alur status | body `{ status, note? }` |

### Comments

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| GET | /tickets/:id/comments | ✓ | pelapor / assignee / admin | urut lama → baru |
| POST | /tickets/:id/comments | ✓ | pelapor / assignee / admin | ditolak kalau tiket `closed`; emit socket |
| DELETE | /comments/:id | ✓ | penulis / admin | |

### AI

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| POST | /ai/triage | ✓ | semua | body `{ title, description }` → `{ categoryId, categoryName, priority, suggestion, relatedArticles[] }`. Prompt menyertakan daftar kategori + judul artikel KB. Kalau AI gagal → 503 `ServiceUnavailable`, form tetap bisa dipakai manual |

### Knowledge base

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| GET | /articles | ✓ | semua | user hanya melihat yang published. Query: `search`, `categoryId`, `page` |
| GET | /articles/:id | ✓ | semua | |
| POST | /articles | ✓ | technician / admin | |
| PUT | /articles/:id | ✓ | penulis / admin | |
| DELETE | /articles/:id | ✓ | penulis / admin | |

### Master & admin

| Method | Path | Auth | Siapa | Keterangan |
|---|---|---|---|---|
| GET | /categories | ✓ | semua | |
| POST | /categories | ✓ | admin | |
| PUT | /categories/:id | ✓ | admin | |
| DELETE | /categories/:id | ✓ | admin | ditolak kalau masih dipakai tiket |
| GET | /users | ✓ | admin | query `search`, `role`, `page` |
| GET | /users/technicians | ✓ | admin | untuk dropdown assign (+ jumlah tiket aktif) |
| PATCH | /users/:id/role | ✓ | admin | tidak boleh mengubah role dirinya sendiri |
| GET | /dashboard/stats | ✓ | technician / admin | admin: global; technician: tiketnya. Jumlah per status, per kategori, per prioritas, rata-rata waktu selesai, beban per teknisi (admin) |

## Socket event

Koneksi memakai `auth: { token }`. Server memvalidasi JWT, lalu socket otomatis join room `user:<id>`.

| Event | Arah | Payload |
|---|---|---|
| `ticket:join` | client → server | `ticketId` (server cek hak akses dulu, lalu join room `ticket:<id>`) |
| `ticket:leave` | client → server | `ticketId` |
| `comment:new` | server → room `ticket:<id>` | comment + User |
| `ticket:updated` | server → room `ticket:<id>` | ticket terbaru (status, technician) + log baru |
| `notification:new` | server → room `user:<id>` | `{ type, ticketId, title, message, createdAt }`: komentar baru di tiketmu, status berubah, kamu di-assign |

Emit dilakukan dari controller setelah data tersimpan (`req.app.get('io')`). Notifikasi tidak disimpan di DB, cukup di store client (hilang saat refresh). Kalau nanti mau disimpan, tambah tabel Notification.

## Halaman client

| Route | View | Login? | Isi |
|---|---|---|---|
| `/login` | Login | - | form + tombol Google |
| `/register` | Register | - | form |
| `/` | Dashboard | ✓ | user: ringkasan tiket saya + tombol "Buat tiket"; technician/admin: kartu angka + grafik |
| `/tickets` | TicketList | ✓ | search, filter, sort, pagination; badge status/prioritas |
| `/tickets/new` | TicketCreate | ✓ | form + tombol "Minta saran AI" (isi otomatis kategori/prioritas, tampilkan solusi awal & artikel terkait) + upload screenshot |
| `/tickets/:id` | TicketDetail | ✓ | detail, lampiran, saran AI, tombol aksi status sesuai role, assign (admin), komentar live, timeline log |
| `/tickets/:id/edit` | TicketEdit | ✓ | pelapor (selama `open`) / admin |
| `/kb` | ArticleList | ✓ | search + filter kategori |
| `/kb/:id` | ArticleDetail | ✓ | render markdown |
| `/kb/new`, `/kb/:id/edit` | ArticleForm | ✓ | technician / admin |
| `/admin/users` | AdminUsers | ✓ admin | tabel user + ubah role |
| `/admin/categories` | AdminCategories | ✓ admin | CRUD kategori |
| `*` | NotFound | - | |

Navguard: `BaseLayout` redirect ke `/login` kalau belum login; route admin redirect ke `/` kalau bukan admin. Navbar berisi lonceng notifikasi (jumlah belum dibaca) dan indikator koneksi socket.

State global:

- Zustand: `useAuth` (token, user, login/logout), `useNotifications` (list, unreadCount, markAllRead)
- Context: `SocketProvider` (isConnected, connect/disconnect mengikuti token)

## Modul

| Modul | Pakai? | Alasan |
|---|---|---|
| Google login | ✅ | login cepat ala "akun kantor"; nilai plus portofolio |
| Upload | ✅ Multer `memoryStorage` → **Cloudinary** | screenshot error sangat membantu teknisi; Cloudinary supaya file tidak hilang di Render/Railway |
| Realtime (Socket.IO) | ✅ | komentar & status live + notifikasi, terasa seperti helpdesk beneran |
| Context | ✅ | `SocketProvider` untuk status koneksi socket |
| AI (Gemini) | ✅ | triage tiket: kategori + prioritas + solusi awal + artikel KB terkait |
| API pihak ketiga | ➖ | Gemini & Cloudinary sudah memenuhi; tidak ada data luar lain yang relevan |
| Payment | ❌ | tidak ada transaksi uang |
| Email | ❌ | sudah ada notifikasi realtime di dalam app |

Library client tambahan: `recharts` (grafik dashboard), `react-markdown` (artikel KB), `motion` (animasi), `sonner` (toast), `cmdk` (command palette), `@dnd-kit/core` (kanban), `canvas-confetti`, `lucide-react`, font `@fontsource-variable`.

## Arah desain

| Hal | Keputusan |
|---|---|
| Nama & nuansa | **Pulse**: "mission control" helpdesk; tenang, cepat, terasa live |
| Warna | brand **teal** (oklch hue ±205), aksen **lime** khusus status live, sidebar gelap `ink-950`; status: sky/amber/emerald/slate |
| Font | Plus Jakarta Sans (UI) + JetBrains Mono (ID tiket, kode, angka kecil) |
| Tema | light / dark / system (`ThemeProvider` di contexts), script anti-flash di `index.html`; palet chart dipilih terpisah per tema |
| Gerak | `constants/motion.js`: transisi halaman, stagger daftar, indikator meluncur (`layoutId`), angka count-up, durasi 150–350 ms, ikut `prefers-reduced-motion` |
| Momen wow | **Kanban drag & drop** (ikut aturan alur status), **command palette Ctrl/Cmd+K**, shimmer AI + hasil muncul bertahap, **confetti** saat tiket ditutup, stepper progres tiket, login showcase parallax |
| Interaksi wajib | skeleton loading, empty/error state, toast, modal konfirmasi, keyboard (Esc, Enter, Ctrl+Enter kirim komentar), responsif, focus ring |

## Data awal (seeder)

- Kategori: Hardware, Software, Network, Account & Access, Printer, Email
- Akun demo (password `password123`): `admin@helpdesk.test`, `tech1@helpdesk.test`, `tech2@helpdesk.test`, `user1@helpdesk.test`, `user2@helpdesk.test`
- ±15 tiket contoh dengan status, prioritas, dan teknisi yang bervariasi, beserta komentar & log
- ±6 artikel KB (reset password, VPN tidak konek, printer offline, Outlook tidak sinkron, laptop lambat, Wi-Fi kantor)

## Env

Server (`server/.env.example`):

```
PORT=3000
SECRET_KEY=
DATABASE_URL=            # production saja
CORS_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=
GEMINI_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Client (`client/.env.example`):

```
VITE_API_BASE=           # kosong saat dev (pakai proxy Vite)
VITE_SOCKET_URL=         # kosong saat dev
VITE_GOOGLE_CLIENT_ID=
```

## Testing

- Jest + Supertest, database `test` terpisah, coverage ≥ 90%
- Gemini & Cloudinary di-mock (`jest.mock('../src/services/...')`), tidak ada panggilan API asli
- Socket di-test dengan `socket.io-client` (join room, terima `comment:new`)
- Wajib di-test: semua transisi status yang valid dan tidak valid per role, serta akses ke tiket milik orang lain (403)

## Deploy

- Client → **Vercel** (SPA rewrite ke `index.html`)
- API → **Render** (Web Service, dukung WebSocket + HTTPS) atau **Railway**
- DB → Postgres dari Railway / Neon / Supabase via `DATABASE_URL`
- Catatan: Render free tier tidur saat idle, jadi request pertama lambat. Tulis ini di README.
- Push/deploy hanya setelah dikonfirmasi user.

## Urutan kerja

1. [x] Server inti: init, config, utils, middleware (authentication, errorHandler), User + auth (register/login/me) + test
2. [x] Category (CRUD admin) + test
3. [x] Ticket: CRUD + authorization + search/filter/pagination + test
4. [x] Ticket: assign + alur status + TicketLog + test
5. [x] Comment + test
6. [x] Article (KB) + test
7. [x] Users admin + dashboard stats + test
8. [x] Modul: Google login → Upload Cloudinary → AI triage → Socket.IO (masing-masing + test)
9. [x] Seeder lengkap
10. [x] Client inti: Vite + Tailwind, baseUrl, api, useAuth, BaseLayout + navguard, Login/Register (+ Google)
11. [x] Halaman tiket: List → Create (AI + upload) → Detail (aksi status, assign, komentar) → Edit
12. [x] SocketProvider + useNotifications + komentar/status live
13. [x] Dashboard (recharts), KB, halaman admin
14. [x] Polish: loading/error/empty state, responsif, 404
14b. [x] Redesign UI (arah desain di atas): komponen `ui/` + `layout/`, dark mode, animasi, kanban, command palette
15. [x] README + dokumentasi API + screenshot (`docs/screenshots/`)
16. [ ] Deploy (setelah konfirmasi)

## Perubahan scope

Dicatat saat mengerjakan server (2026-12-10):

- List tiket untuk **technician** = tiket yang di-assign ke dia **+ tiket yang dia laporkan sendiri** (teknisi juga bisa punya masalah IT).
- Admin bisa memfilter `technicianId=unassigned` untuk melihat tiket yang belum di-assign.
- Socket: admin otomatis join room `role:admin` dan menerima `notification:new` setiap ada tiket baru. Ada tambahan event `comment:deleted` dan `ticket:deleted` ke room tiket.
- Dashboard: tambahan `trend` (jumlah tiket dibuat 7 hari terakhir), `recent` (5 tiket terbaru), dan `unassigned` (admin).
- Upload: file divalidasi dulu, baru diupload ke Cloudinary, supaya tidak ada file yatim kalau validasi gagal. Upload gagal → 503, tiket tidak tersimpan.
- Gemini memakai SDK `@google/genai` (paket lama `@google/generative-ai` sudah deprecated), model default `gemini-3.8-flash` dan bisa diganti lewat env `GEMINI_MODEL`.
- Login Google menolak email yang belum terverifikasi.

Dicatat saat mengerjakan client (2026-12-10):

- Teks UI memakai **bahasa Inggris**, supaya konsisten dengan pesan error dari server (portofolio). Data demo tetap berbahasa Indonesia.
- Halaman login punya tombol **akun demo** (Employee / Technician / Admin) supaya reviewer bisa langsung mencoba.
- Dashboard karyawan (role `user`) tidak memakai `/dashboard/stats`: jumlah per status diambil dari `/tickets?status=...`, ditambah tiket terbaru dan artikel KB.
- `GET /dashboard/stats` menerima `?tz=` (zona waktu browser) supaya grafik tren 7 hari memakai tanggal lokal, bukan UTC.
- Setiap chart punya tombol **Table** (tampilan tabel) untuk aksesibilitas; palet chart divalidasi (biru & oranye, aman untuk buta warna).
- Halaman di-load per route (`React.lazy`), jadi recharts & markdown tidak ikut bundle awal.
- Lint client memakai `oxlint` (bawaan template Vite terbaru); aturan `set-state-in-effect` & `exhaustive-deps` dimatikan karena pola `fetchX` mentor.

Dicatat saat redesign client (2026-12-10):

- Tampilan versi pertama terlalu polos. Client dirombak total: struktur folder tetap, fungsi tetap, tampilan & interaksi baru (lihat **Arah desain**).
- `components/` dibagi: `ui/` (Button, Field, Modal, Badge, Skeleton, ...), `layout/` (Sidebar, Topbar, CommandPalette, route guard, ...), dan per domain (`auth/`, `dashboard/`, `ticket/`, `kb/`).
- SweetAlert2 diganti `sonner` (toast) + `ConfirmDialog` milik sendiri (`stores/useConfirm.js`, dipanggil `await confirm({...})`). Ubah status tiket memakai modal dengan catatan.
- List tiket punya tampilan **Board** (`/tickets?view=board`, maks. 100 tiket): kartu digeser antar kolom → `PATCH /tickets/:id/status`, update optimistis, dibatalkan kalau server menolak; perpindahan yang tidak diizinkan role ditolak di client dengan toast.
- Pencarian tiket, artikel, dan user berjalan otomatis (debounce 400 ms), tanpa tombol Search.
- Bundle dipecah: `react`, `motion`, `charts`, `vendor` (vite `advancedChunks`).


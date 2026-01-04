# Imagis

<p align="center">
  <img src="logo.png" alt="Imagis Logo" width="120" height="120">
</p>

<p align="center">
  <strong>Layanan Image Hosting Self-hosted & Manajemen Aset</strong>
</p>

<p align="center">
  <a href="#tentang">Tentang</a> •
  <a href="#fitur">Fitur</a> •
  <a href="#benchmark">Benchmark</a> •
  <a href="#instalasi">Instalasi</a> •
  <a href="#api">API</a> •
  <a href="#docker">Docker</a>
</p>

<p align="center">
  <b>Bahasa:</b> <a href="README.md">English</a> | Indonesia
</p>

---

![Imagis Dashboard](screenshoot/Admin.png)

## Tentang

Imagis adalah layanan image hosting self-hosted untuk developer, blogger, dan tim yang membutuhkan kontrol penuh atas aset gambar tanpa bergantung pada layanan pihak ketiga.

### Kenapa Self-hosted?

- **Privasi** - Gambar tetap di server Anda sendiri
- **Tanpa Batas** - Tidak ada batasan upload atau bandwidth
- **Kontrol Penuh** - Kelola user, storage, dan akses sesuai kebutuhan
- **Integrasi API** - Mudah diintegrasikan dengan aplikasi atau CMS

### Kegunaan

- Image hosting personal untuk blog atau website
- Manajemen aset untuk tim development
- Backend penyimpanan gambar untuk aplikasi mobile/web
- Alternatif privat untuk Imgur atau Cloudinary

## Fitur

- **Upload & Manajemen Gambar** - Upload, organisasi, dan kelola gambar
- **Organisasi Folder** - Buat folder untuk mengorganisir gambar
- **Resize On-the-fly** - Ubah ukuran gambar via parameter URL
- **Generasi Thumbnail** - Pembuatan thumbnail otomatis
- **Share Link** - Link berbagi dengan proteksi password
- **Autentikasi API Key** - Akses API aman untuk integrasi
- **Manajemen User** - Multi-user dengan kontrol admin
- **Kuota Storage** - Batas penyimpanan per user
- **Mode Gelap/Terang** - Dukungan tema
- **Drag & Drop Upload** - Upload dengan drag-and-drop atau paste
- **Operasi Massal** - Kelola banyak gambar sekaligus

## Tech Stack

| Kategori              | Teknologi                           |
| --------------------- | ----------------------------------- |
| **Backend**           | Bun + NestJS + TypeScript           |
| **Frontend**          | React + Vite + Tailwind CSS         |
| **Database**          | SQLite via Prisma ORM               |
| **Image Processing**  | Sharp                               |
| **Autentikasi**       | JWT (HTTP-only cookies) + API Keys  |

## Benchmark

| Operasi              | Waktu      | Catatan                    |
| -------------------- | ---------- | -------------------------- |
| Serve Gambar         | ~2-3ms     | Serving file langsung      |
| Resize On-the-fly    | ~26ms      | Request pertama            |
| Resize (cached)      | ~2-4ms     | Request berikutnya         |
| Thumbnail            | ~2-4ms     | Thumbnail 200x200          |
| Upload (1080p)       | ~40-60ms   | Gambar JPEG 13KB           |
| Penggunaan Memory    | ~9MB       | RSS saat idle              |
| Concurrent (10 req)  | ~5.5ms avg | Request paralel            |

## Instalasi

### Prasyarat

- [Bun](https://bun.sh) v1.0 atau lebih baru

### Quick Start

```bash
git clone https://github.com/IrfanArsyad/imagis.git
cd imagis
bun install
cp .env.example .env
bun run db:migrate
bun run build:web
bun run dev
```

### Environment Variables

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-super-secret-jwt-key"
PORT=3000
NODE_ENV=development
```

## API

### Autentikasi

1. **JWT Token** - Cookie-based untuk web
2. **API Key** - Header-based untuk aplikasi eksternal

```bash
curl -X POST \
  -H "X-API-Key: your_api_key" \
  -F "file=@image.png" \
  http://localhost:3000/images/upload
```

### Endpoints

#### Images

| Method | Endpoint                      | Deskripsi             |
| ------ | ----------------------------- | --------------------- |
| POST   | `/images/upload`              | Upload gambar         |
| GET    | `/images`                     | Daftar gambar user    |
| GET    | `/i/:filename`                | Serve gambar (public) |
| GET    | `/i/:filename?w=200&h=200`    | Resize on-the-fly     |
| GET    | `/i/:filename?thumb=true`     | Dapatkan thumbnail    |
| DELETE | `/images/:id`                 | Hapus gambar          |
| POST   | `/images/bulk-delete`         | Hapus banyak          |

#### Folders

| Method | Endpoint        | Deskripsi     |
| ------ | --------------- | ------------- |
| POST   | `/folders`      | Buat folder   |
| GET    | `/folders`      | Daftar folder |
| DELETE | `/folders/:id`  | Hapus folder  |

#### API Keys

| Method | Endpoint         | Deskripsi      |
| ------ | ---------------- | -------------- |
| POST   | `/api-keys`      | Buat API key   |
| GET    | `/api-keys`      | Daftar API key |
| DELETE | `/api-keys/:id`  | Cabut API key  |

#### Shares

| Method | Endpoint     | Deskripsi             |
| ------ | ------------ | --------------------- |
| POST   | `/shares`    | Buat share link       |
| GET    | `/shares`    | Daftar share links    |
| GET    | `/s/:token`  | Akses gambar di-share |

## Docker

### Quick Start

```bash
git clone https://github.com/IrfanArsyad/imagis.git
cd imagis
export JWT_SECRET=$(openssl rand -hex 32)
docker compose up -d --build
```

Buat user admin:
```bash
docker compose exec imagis bun -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();
bcrypt.hash('password', 10).then(hash => {
  prisma.user.upsert({
    where: { email: 'admin@imagis.com' },
    update: {},
    create: { email: 'admin@imagis.com', password: hash, name: 'Admin', isAdmin: true }
  }).then(() => { console.log('Admin user created!'); process.exit(0); });
});
"
```

### Kredensial Default

| Field    | Value              |
| -------- | ------------------ |
| Email    | `admin@imagis.com` |
| Password | `password`         |

### Perintah

| Perintah                         | Deskripsi                 |
| -------------------------------- | ------------------------- |
| `docker compose up -d --build`   | Build dan jalankan        |
| `docker compose down`            | Hentikan                  |
| `docker compose logs -f`         | Lihat logs                |
| `docker compose restart`         | Restart                   |
| `docker compose down -v`         | Hentikan dan hapus data   |

### Backup & Restore

```bash
# Backup
docker compose exec imagis cat /app/prisma/imagis.db > backup.db
docker compose cp imagis:/app/uploads ./uploads-backup

# Restore
docker compose cp backup.db imagis:/app/prisma/imagis.db
docker compose cp ./uploads-backup/. imagis:/app/uploads/
docker compose restart
```

## Lisensi

MIT License

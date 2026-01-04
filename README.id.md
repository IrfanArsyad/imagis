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

Imagis adalah layanan image hosting yang bisa di-host sendiri (self-hosted), dirancang untuk developer, blogger, dan tim yang membutuhkan kontrol penuh atas aset gambar mereka tanpa bergantung pada layanan pihak ketiga.

### Kenapa Self-hosted?

- **Privasi** - Gambar Anda tetap di server Anda sendiri
- **Tanpa Batas** - Tidak ada batasan upload atau bandwidth dari pihak ketiga
- **Kontrol Penuh** - Kelola user, storage, dan akses sesuai kebutuhan
- **Integrasi API** - Mudah diintegrasikan dengan aplikasi atau CMS Anda

### Kegunaan

- Image hosting personal untuk blog atau website
- Manajemen aset untuk tim development
- Backend penyimpanan gambar untuk aplikasi mobile/web
- Alternatif privat untuk layanan seperti Imgur atau Cloudinary

## Fitur

- **Upload & Manajemen Gambar** - Upload, organisasi, dan kelola gambar dengan mudah
- **Organisasi Folder** - Buat folder untuk mengorganisir gambar
- **Resize On-the-fly** - Ubah ukuran gambar secara dinamis via parameter URL
- **Generasi Thumbnail** - Pembuatan thumbnail otomatis untuk loading lebih cepat
- **Share Link** - Buat link berbagi dengan proteksi password opsional
- **Autentikasi API Key** - Akses API aman untuk integrasi eksternal
- **Manajemen User** - Dukungan multi-user dengan kontrol admin
- **Kuota Storage** - Atur batas penyimpanan per user
- **Mode Gelap/Terang** - UI modern dengan dukungan tema
- **Drag & Drop Upload** - Upload mudah dengan drag-and-drop atau paste
- **Operasi Massal** - Pilih dan kelola banyak gambar sekaligus

## Tech Stack

| Kategori              | Teknologi                           |
| --------------------- | ----------------------------------- |
| **Backend**           | Bun + NestJS + TypeScript           |
| **Frontend**          | React + Vite + Tailwind CSS         |
| **Database**          | SQLite via Prisma ORM               |
| **Image Processing**  | Sharp                               |
| **Autentikasi**       | JWT (HTTP-only cookies) + API Keys  |

## Benchmark

Performa diuji pada environment development lokal:

| Operasi              | Waktu      | Catatan                    |
| -------------------- | ---------- | -------------------------- |
| Serve Gambar         | ~2-3ms     | Serving file langsung      |
| Resize On-the-fly    | ~26ms      | Request pertama            |
| Resize (cached)      | ~2-4ms     | Request berikutnya         |
| Thumbnail            | ~2-4ms     | Thumbnail 200x200          |
| Upload (1080p)       | ~40-60ms   | Gambar JPEG 13KB           |
| Penggunaan Memory    | ~9MB       | RSS saat idle              |
| Concurrent (10 req)  | ~5.5ms avg | Request paralel            |

> Benchmark dilakukan dengan Bun runtime. Hasil dapat berbeda tergantung hardware dan ukuran gambar.

## Instalasi

### Prasyarat

- [Bun](https://bun.sh) v1.0 atau lebih baru
- Node.js 18+ (opsional, untuk kompatibilitas)

### Quick Start

```bash
# Clone repository
git clone https://github.com/yourusername/imagis.git
cd imagis

# Install dependencies
bun install

# Setup environment
cp .env.example .env
# Edit .env sesuai kebutuhan

# Jalankan migrasi database
bun run db:migrate

# Build frontend
bun run build:web

# Jalankan server
bun run dev
```

### Environment Variables

Buat file `.env` di direktori root:

```env
# Database
DATABASE_URL="file:./dev.db"

# JWT Secret (generate string random)
JWT_SECRET="your-super-secret-jwt-key"

# Server
PORT=3000
NODE_ENV=development

# Frontend URL (untuk CORS)
FRONTEND_URL="http://localhost:5173"
```

## Penggunaan

### Menjalankan Server

```bash
# Mode development
bun run dev

# Mode production
bun run start

# Dengan port kustom
PORT=7171 bun run dev
```

### Perintah yang Tersedia

| Perintah              | Deskripsi                                |
| --------------------- | ---------------------------------------- |
| `bun run dev`         | Jalankan backend server (default 3000)   |
| `bun run dev:web`     | Jalankan frontend dev server (port 5173) |
| `bun run build:web`   | Build frontend untuk production          |
| `bun run db:migrate`  | Jalankan migrasi Prisma                  |
| `bun run db:studio`   | Buka Prisma Studio                       |

## API

### Autentikasi

Imagis mendukung dua metode autentikasi:

1. **JWT Token** (Cookie-based untuk web)
2. **API Key** (Header-based untuk aplikasi eksternal)

```bash
# Menggunakan API Key
curl -X POST \
  -H "X-API-Key: your_api_key" \
  -F "file=@image.png" \
  http://localhost:3000/images/upload
```

### Endpoints

#### Auth

| Method | Endpoint                | Deskripsi                   |
| ------ | ----------------------- | --------------------------- |
| POST   | `/auth/login`           | Login dan dapatkan JWT      |
| POST   | `/auth/logout`          | Logout dan hapus session    |
| POST   | `/auth/forgot-password` | Request reset password      |
| POST   | `/auth/reset-password`  | Reset password dengan token |

#### Images

| Method | Endpoint                      | Deskripsi               |
| ------ | ----------------------------- | ----------------------- |
| POST   | `/images/upload`              | Upload gambar           |
| GET    | `/images`                     | Daftar gambar user      |
| GET    | `/i/:filename`                | Serve gambar (public)   |
| GET    | `/i/:filename?w=200&h=200`    | Resize on-the-fly       |
| GET    | `/i/:filename?thumb=true`     | Dapatkan thumbnail      |
| DELETE | `/images/:id`                 | Hapus gambar            |
| POST   | `/images/bulk-delete`         | Hapus banyak gambar     |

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

### Transformasi Gambar

Transformasi gambar on-the-fly menggunakan parameter URL:

```
# Resize ke dimensi tertentu
/i/image.png?w=800&h=600

# Resize lebar saja (jaga aspect ratio)
/i/image.png?w=400

# Dapatkan thumbnail (200x200)
/i/image.png?thumb=true
```

## Struktur Proyek

```
imagis/
├── src/                  # Backend (NestJS)
│   ├── auth/             # Modul autentikasi
│   ├── users/            # Modul users
│   ├── images/           # Modul images (core)
│   ├── folders/          # Modul folders
│   ├── api-keys/         # Modul API Keys
│   ├── shares/           # Modul share links
│   ├── admin/            # Modul admin
│   ├── prisma/           # Prisma service
│   └── common/           # Guards, decorators
├── web/                  # Frontend (React + Vite)
│   └── src/
│       ├── components/   # Komponen UI
│       ├── pages/        # Komponen halaman
│       ├── contexts/     # React contexts
│       └── lib/          # Utilities
├── prisma/               # Schema database
├── uploads/              # Penyimpanan gambar
└── screenshoot/          # Screenshots
```

## Docker

### Quick Start dengan Docker

```bash
# 1. Clone repository
git clone https://github.com/yourusername/imagis.git
cd imagis

# 2. Set JWT secret (penting untuk keamanan!)
export JWT_SECRET=$(openssl rand -hex 32)

# 3. Build dan jalankan
docker compose up -d --build

# 4. Tunggu container start, lalu buat user admin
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

# 5. Lihat logs
docker compose logs -f
```

### Akses Aplikasi

| URL                          | Deskripsi        |
| ---------------------------- | ---------------- |
| http://localhost:7171        | Aplikasi utama   |
| http://localhost:7171/login  | Halaman login    |
| http://localhost:7171/admin  | Panel admin      |

### Kredensial Admin Default

| Field    | Value              |
| -------- | ------------------ |
| Email    | `admin@imagis.com` |
| Password | `password`         |

> **Penting:** Ganti password default setelah login pertama!

### File Docker Compose

Konfigurasi `docker-compose.yml`:

```yaml
services:
  imagis:
    build: .
    container_name: imagis
    ports:
      - "7171:7171"
    volumes:
      - imagis-uploads:/app/uploads
      - imagis-data:/app/prisma
    environment:
      - PORT=7171
      - NODE_ENV=production
      - DATABASE_URL=file:/app/prisma/imagis.db
      - JWT_SECRET=${JWT_SECRET:-change-this-secret-key}
    restart: unless-stopped

volumes:
  imagis-uploads:
  imagis-data:
```

### Referensi Perintah Docker

| Perintah                         | Deskripsi                   |
| -------------------------------- | --------------------------- |
| `docker compose up -d --build`   | Build dan jalankan          |
| `docker compose down`            | Hentikan container          |
| `docker compose logs -f`         | Lihat logs live             |
| `docker compose restart`         | Restart container           |
| `docker compose exec imagis sh`  | Masuk ke shell container    |
| `docker compose down -v`         | Hentikan dan hapus data     |

### Buat User Tambahan

```bash
docker compose exec imagis bun -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();
bcrypt.hash('yourpassword', 10).then(hash => {
  prisma.user.create({
    data: {
      email: 'newuser@example.com',
      password: hash,
      name: 'New User',
      isAdmin: false
    }
  }).then(u => { console.log('User created:', u.email); process.exit(0); });
});
"
```

### Backup & Restore

```bash
# Backup database
docker compose exec imagis cat /app/prisma/imagis.db > backup.db

# Backup uploads
docker compose cp imagis:/app/uploads ./uploads-backup

# Restore database
docker compose cp backup.db imagis:/app/prisma/imagis.db
docker compose restart

# Restore uploads
docker compose cp ./uploads-backup/. imagis:/app/uploads/
```

### Ganti Port

Untuk menggunakan port berbeda, edit `docker-compose.yml`:

```yaml
ports:
  - "8080:7171"  # Akses via http://localhost:8080
```

## Panel Admin

Akses panel admin di `/admin` untuk:
- Lihat statistik sistem
- Monitor penggunaan disk server
- Kelola user dan kuota storage
- Berikan/cabut permission admin

## Lisensi

MIT License - bebas digunakan untuk keperluan personal maupun komersial.

---

<p align="center">
  Dibuat dengan Bun, NestJS, dan React
</p>

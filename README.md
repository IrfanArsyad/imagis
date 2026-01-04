# Imagis

<p align="center">
  <img src="logo.png" alt="Imagis Logo" width="120" height="120">
</p>

<p align="center">
  <strong>Self-hosted Image Hosting & Asset Management Service</strong>
</p>

<p align="center">
  <a href="#about">About</a> •
  <a href="#features">Features</a> •
  <a href="#benchmark">Benchmark</a> •
  <a href="#installation">Installation</a> •
  <a href="#api">API</a> •
  <a href="#docker">Docker</a>
</p>

<p align="center">
  <b>Language:</b> English | <a href="README.id.md">Indonesia</a>
</p>

---

![Imagis Dashboard](screenshoot/Admin.png)

## About

Imagis is a self-hosted image hosting service designed for developers, bloggers, and teams who need full control over their image assets without relying on third-party services.

### Why Self-hosted?

- **Privacy** - Your images stay on your own server
- **No Limits** - No upload or bandwidth restrictions from third parties
- **Full Control** - Manage users, storage, and access as needed
- **API Integration** - Easy to integrate with your apps or CMS

### Use Cases

- Personal image hosting for blogs or websites
- Asset management for development teams
- Backend image storage for mobile/web applications
- Private alternative to services like Imgur or Cloudinary

## Features

- **Image Upload & Management** - Upload, organize, and manage your images
- **Folder Organization** - Create folders to organize your images
- **On-the-fly Resizing** - Resize images dynamically via URL parameters
- **Thumbnail Generation** - Automatic thumbnail generation
- **Share Links** - Shareable links with optional password protection
- **API Key Authentication** - Secure API access for integrations
- **User Management** - Multi-user support with admin controls
- **Storage Quotas** - Set storage limits per user
- **Dark/Light Mode** - Theme support
- **Drag & Drop Upload** - Easy upload with drag-and-drop or paste
- **Bulk Operations** - Manage multiple images at once

## Tech Stack

| Category              | Technology                          |
| --------------------- | ----------------------------------- |
| **Backend**           | Bun + NestJS + TypeScript           |
| **Frontend**          | React + Vite + Tailwind CSS         |
| **Database**          | SQLite via Prisma ORM               |
| **Image Processing**  | Sharp                               |
| **Authentication**    | JWT (HTTP-only cookies) + API Keys  |

## Benchmark

| Operation            | Time       | Notes                      |
| -------------------- | ---------- | -------------------------- |
| Image Serve          | ~2-3ms     | Direct file serving        |
| On-the-fly Resize    | ~26ms      | First request (processing) |
| Resize (cached)      | ~2-4ms     | Subsequent requests        |
| Thumbnail            | ~2-4ms     | 200x200 thumbnail          |
| Upload (1080p)       | ~40-60ms   | 13KB JPEG image            |
| Memory Usage         | ~9MB       | RSS at idle                |
| Concurrent (10 req)  | ~5.5ms avg | Parallel requests          |

## Installation

### Prerequisites

- [Bun](https://bun.sh) v1.0 or later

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

### Authentication

1. **JWT Token** - Cookie-based for web
2. **API Key** - Header-based for external apps

```bash
curl -X POST \
  -H "X-API-Key: your_api_key" \
  -F "file=@image.png" \
  http://localhost:3000/images/upload
```

### Endpoints

#### Images

| Method | Endpoint                      | Description           |
| ------ | ----------------------------- | --------------------- |
| POST   | `/images/upload`              | Upload image          |
| GET    | `/images`                     | List user's images    |
| GET    | `/i/:filename`                | Serve image (public)  |
| GET    | `/i/:filename?w=200&h=200`    | Resize on-the-fly     |
| GET    | `/i/:filename?thumb=true`     | Get thumbnail         |
| DELETE | `/images/:id`                 | Delete image          |
| POST   | `/images/bulk-delete`         | Delete multiple       |

#### Folders

| Method | Endpoint        | Description    |
| ------ | --------------- | -------------- |
| POST   | `/folders`      | Create folder  |
| GET    | `/folders`      | List folders   |
| DELETE | `/folders/:id`  | Delete folder  |

#### API Keys

| Method | Endpoint         | Description     |
| ------ | ---------------- | --------------- |
| POST   | `/api-keys`      | Create API key  |
| GET    | `/api-keys`      | List API keys   |
| DELETE | `/api-keys/:id`  | Revoke API key  |

#### Shares

| Method | Endpoint     | Description          |
| ------ | ------------ | -------------------- |
| POST   | `/shares`    | Create share link    |
| GET    | `/shares`    | List share links     |
| GET    | `/s/:token`  | Access shared image  |

## Docker

### Quick Start

```bash
git clone https://github.com/IrfanArsyad/imagis.git
cd imagis
export JWT_SECRET=$(openssl rand -hex 32)
docker compose up -d --build
```

Create admin user:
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

### Default Credentials

| Field    | Value              |
| -------- | ------------------ |
| Email    | `admin@imagis.com` |
| Password | `password`         |

### Commands

| Command                          | Description               |
| -------------------------------- | ------------------------- |
| `docker compose up -d --build`   | Build and start           |
| `docker compose down`            | Stop                      |
| `docker compose logs -f`         | View logs                 |
| `docker compose restart`         | Restart                   |
| `docker compose down -v`         | Stop and delete all data  |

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

## License

MIT License

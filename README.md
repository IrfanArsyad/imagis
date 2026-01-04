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

- **Image Upload & Management** - Upload, organize, and manage your images with ease
- **Folder Organization** - Create folders to organize your images
- **On-the-fly Resizing** - Resize images dynamically via URL parameters
- **Thumbnail Generation** - Automatic thumbnail generation for faster loading
- **Share Links** - Create shareable links with optional password protection
- **API Key Authentication** - Secure API access for external integrations
- **User Management** - Multi-user support with admin controls
- **Storage Quotas** - Set storage limits per user
- **Dark/Light Mode** - Beautiful UI with theme support
- **Drag & Drop Upload** - Easy drag-and-drop or paste to upload
- **Bulk Operations** - Select and manage multiple images at once

## Tech Stack

| Category              | Technology                          |
| --------------------- | ----------------------------------- |
| **Backend**           | Bun + NestJS + TypeScript           |
| **Frontend**          | React + Vite + Tailwind CSS         |
| **Database**          | SQLite via Prisma ORM               |
| **Image Processing**  | Sharp                               |
| **Authentication**    | JWT (HTTP-only cookies) + API Keys  |

## Benchmark

Performance tested on local development environment:

| Operation            | Time       | Notes                      |
| -------------------- | ---------- | -------------------------- |
| Image Serve          | ~2-3ms     | Direct file serving        |
| On-the-fly Resize    | ~26ms      | First request (processing) |
| Resize (cached)      | ~2-4ms     | Subsequent requests        |
| Thumbnail            | ~2-4ms     | 200x200 thumbnail          |
| Upload (1080p)       | ~40-60ms   | 13KB JPEG image            |
| Memory Usage         | ~9MB       | RSS at idle                |
| Concurrent (10 req)  | ~5.5ms avg | Parallel requests          |

> Benchmark performed with Bun runtime. Results may vary based on hardware and image size.

## Installation

### Prerequisites

- [Bun](https://bun.sh) v1.0 or later
- Node.js 18+ (optional, for compatibility)

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/imagis.git
cd imagis

# Install dependencies
bun install

# Setup environment
cp .env.example .env
# Edit .env with your settings

# Run database migrations
bun run db:migrate

# Build frontend
bun run build:web

# Start the server
bun run dev
```

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="file:./dev.db"

# JWT Secret (generate a random string)
JWT_SECRET="your-super-secret-jwt-key"

# Server
PORT=3000
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL="http://localhost:5173"
```

## Usage

### Running the Server

```bash
# Development mode
bun run dev

# Production mode
bun run start

# With custom port
PORT=7171 bun run dev
```

### Available Commands

| Command               | Description                              |
| --------------------- | ---------------------------------------- |
| `bun run dev`         | Start backend server (default port 3000) |
| `bun run dev:web`     | Start frontend dev server (port 5173)    |
| `bun run build:web`   | Build frontend for production            |
| `bun run db:migrate`  | Run Prisma migrations                    |
| `bun run db:studio`   | Open Prisma Studio                       |

## API

### Authentication

Imagis supports two authentication methods:

1. **JWT Token** (Cookie-based for web)
2. **API Key** (Header-based for external apps)

```bash
# Using API Key
curl -X POST \
  -H "X-API-Key: your_api_key" \
  -F "file=@image.png" \
  http://localhost:3000/images/upload
```

### Endpoints

#### Auth

| Method | Endpoint                | Description              |
| ------ | ----------------------- | ------------------------ |
| POST   | `/auth/login`           | Login and get JWT token  |
| POST   | `/auth/logout`          | Logout and clear session |
| POST   | `/auth/forgot-password` | Request password reset   |
| POST   | `/auth/reset-password`  | Reset password with token|

#### Images

| Method | Endpoint                      | Description                   |
| ------ | ----------------------------- | ----------------------------- |
| POST   | `/images/upload`              | Upload image (multipart)      |
| GET    | `/images`                     | List user's images            |
| GET    | `/i/:filename`                | Serve image (public)          |
| GET    | `/i/:filename?w=200&h=200`    | Resize on-the-fly             |
| GET    | `/i/:filename?thumb=true`     | Get thumbnail                 |
| DELETE | `/images/:id`                 | Delete image                  |
| POST   | `/images/bulk-delete`         | Delete multiple images        |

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

### Image Transformations

Transform images on-the-fly using URL parameters:

```
# Resize to specific dimensions
/i/image.png?w=800&h=600

# Resize width only (maintain aspect ratio)
/i/image.png?w=400

# Get thumbnail (200x200)
/i/image.png?thumb=true
```

## Project Structure

```
imagis/
├── src/                  # Backend (NestJS)
│   ├── auth/             # Authentication module
│   ├── users/            # Users module
│   ├── images/           # Images module (core)
│   ├── folders/          # Folders module
│   ├── api-keys/         # API Keys module
│   ├── shares/           # Share links module
│   ├── admin/            # Admin module
│   ├── prisma/           # Prisma service
│   └── common/           # Shared guards, decorators
├── web/                  # Frontend (React + Vite)
│   └── src/
│       ├── components/   # UI components
│       ├── pages/        # Page components
│       ├── contexts/     # React contexts
│       └── lib/          # Utilities
├── prisma/               # Database schema
├── uploads/              # Image storage
└── screenshoot/          # Screenshots
```

## Docker

### Quick Start with Docker

```bash
# 1. Clone repository
git clone https://github.com/yourusername/imagis.git
cd imagis

# 2. Set JWT secret (important for security!)
export JWT_SECRET=$(openssl rand -hex 32)

# 3. Build and run
docker compose up -d --build

# 4. Wait for container to start, then create admin user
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

# 5. View logs
docker compose logs -f
```

### Access the App

| URL                          | Description      |
| ---------------------------- | ---------------- |
| http://localhost:7171        | Main application |
| http://localhost:7171/login  | Login page       |
| http://localhost:7171/admin  | Admin panel      |

### Default Admin Credentials

| Field    | Value              |
| -------- | ------------------ |
| Email    | `admin@imagis.com` |
| Password | `password`         |

> **Important:** Change the default password after first login!

### Docker Compose File

The `docker-compose.yml` configuration:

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

### Docker Commands Reference

| Command                          | Description                |
| -------------------------------- | -------------------------- |
| `docker compose up -d --build`   | Build and start container  |
| `docker compose down`            | Stop container             |
| `docker compose logs -f`         | View live logs             |
| `docker compose restart`         | Restart container          |
| `docker compose exec imagis sh`  | Enter container shell      |
| `docker compose down -v`         | Stop and delete all data   |

### Create Additional Users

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

### Change Port

To use a different port, edit `docker-compose.yml`:

```yaml
ports:
  - "8080:7171"  # Access via http://localhost:8080
```

## Admin Panel

Access the admin panel at `/admin` to:
- View system statistics
- Monitor server disk usage
- Manage users and storage quotas
- Grant/revoke admin permissions

## License

MIT License - feel free to use this project for personal or commercial purposes.

---

<p align="center">
  Made with Bun, NestJS, and React
</p>

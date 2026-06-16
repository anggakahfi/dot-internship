# Simple Blog REST API — NestJS + TypeScript

REST API sederhana untuk blog (Users & Posts) dengan NestJS, TypeScript, Prisma, dan PostgreSQL.

## Mapping ke Kriteria Task

| Kriteria | Solusi |
|---|---|
| a. 2 CRUD berkaitan | **Users** (register) & **Posts** (CRUD, relasi ke User) |
| b. Database SQL | **PostgreSQL** via **Prisma ORM** |
| c. Auth JWT | **@nestjs/jwt** + **@nestjs/passport** — login → JWT token → guard di endpoint |
| d. E2E testing | **Jest + Supertest** — test auth flow (register, login, akses dengan/tanpa token) |
| e. Pattern project | **Modular Architecture** bawaan NestJS (module per feature) |
| f. Penjelasan pattern | Ditulis di **README.md** |
| g. Dokumentasi API | **Swagger / OpenAPI** via `@nestjs/swagger` |

---

## Tech Stack

- **Runtime**: Node.js
- **Framework**: NestJS (TypeScript)
- **ORM**: Prisma
- **Database**: PostgreSQL
- **Auth**: JWT (passport-jwt)
- **Docs**: Swagger
- **Testing**: Jest + Supertest (bawaan NestJS)

---

## Database Schema (Prisma)

```prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  password  String
  name      String
  posts     Post[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  content   String
  published Boolean  @default(false)
  author    User     @relation(fields: [authorId], references: [id])
  authorId  Int
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Relasi: **User 1 → N Post** (satu user bisa punya banyak post).

---

## Struktur Folder (Modular Architecture)

```
src/
├── app.module.ts              # Root module
├── main.ts                    # Bootstrap + Swagger setup
├── prisma/
│   ├── prisma.module.ts       # Prisma module (global)
│   └── prisma.service.ts      # PrismaClient wrapper
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts     # POST /auth/register, POST /auth/login
│   ├── auth.service.ts        # register, login, validateUser
│   ├── dto/
│   │   ├── register.dto.ts
│   │   └── login.dto.ts
│   ├── jwt.strategy.ts        # Passport JWT strategy
│   └── jwt-auth.guard.ts      # Guard untuk protect endpoint
├── users/
│   ├── users.module.ts
│   └── users.service.ts       # findByEmail, findById (helper, tidak expose ke API)
└── posts/
    ├── posts.module.ts
    ├── posts.controller.ts    # CRUD: GET, POST, PATCH, DELETE /posts
    ├── posts.service.ts       # Business logic posts
    └── dto/
        ├── create-post.dto.ts
        └── update-post.dto.ts
```

> [!NOTE]
> **Kenapa pattern ini?** Modular Architecture adalah pattern bawaan dan recommended NestJS. Setiap fitur (auth, users, posts) jadi module terpisah. Ini membuat kode terorganisir dan mudah di-maintain meskipun project berkembang. Untuk level entry, ini pattern paling natural di NestJS.

---

## Endpoint API

### Auth (Public)
| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/auth/register` | Register user baru (email, password, name) |
| POST | `/auth/login` | Login, return JWT access_token |

### Posts (Protected — butuh JWT)
| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/posts` | Buat post baru (title, content) |
| GET | `/posts` | List semua post |
| GET | `/posts/:id` | Detail satu post |
| PATCH | `/posts/:id` | Update post |
| DELETE | `/posts/:id` | Hapus post |

> [!NOTE]
> Semua endpoint posts dilindungi JWT (`@UseGuards(JwtAuthGuard)`). Tidak ada ownership check — user yang sudah login bisa akses semua operasi. Ini menyederhanakan logic tanpa mengurangi demonstrasi auth JWT.

---

## Auth Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Client->>API: POST /auth/register {email, password, name}
    API->>DB: Insert user (password di-hash bcrypt)
    DB-->>API: User created
    API-->>Client: { message: "registered" }

    Client->>API: POST /auth/login {email, password}
    API->>DB: Find user by email
    DB-->>API: User data
    API->>API: Verify password (bcrypt compare)
    API-->>Client: { access_token: "jwt..." }

    Client->>API: POST /posts {title, content} + Bearer token
    API->>API: JwtAuthGuard → validate token
    API->>DB: Insert post (authorId dari token)
    DB-->>API: Post created
    API-->>Client: { id, title, content, authorId }

    Note over API: Password TIDAK pernah dikembalikan ke client<br/>(di-exclude via Prisma select)
```

---

## E2E Testing

File: `test/auth.e2e-spec.ts`

Test case yang akan dibuat:

1. **Register** → `POST /auth/register` → expect 201
2. **Login** → `POST /auth/login` → expect 200 + access_token
3. **Akses protected endpoint tanpa token** → `POST /posts` tanpa header → expect 401
4. **Akses protected endpoint dengan token** → `POST /posts` dengan Bearer token → expect 201
5. **Akses dengan token invalid** → expect 401

> [!NOTE]
> E2E test akan pakai database test terpisah (via `.env.test`) supaya tidak mengganggu data development.

---

## Best Practices yang Diterapkan

| Practice | Implementasi | Effort |
|---|---|---|
| **Exclude password dari response** | Semua Prisma query yang return User pakai `select` tanpa field `password` | 1 baris per query |
| **Global ValidationPipe** | `app.useGlobalPipes(new ValidationPipe())` di `main.ts` | 1 baris |
| **Password hashing** | Bcrypt hash sebelum simpan ke DB | 1 baris |
| **Environment variables** | `.env` untuk DB URL dan JWT secret, `.env.test` untuk testing | 2 file |
| **`.gitignore`** | Exclude `node_modules`, `.env`, `dist` | 1 file |

---

## Proposed Changes (Langkah Implementasi)

### 1. Project Setup

#### [NEW] NestJS project (scaffold)

- `npx @nestjs/cli new ./` — generate project
- Install dependencies:
  - `prisma`, `@prisma/client`
  - `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`
  - `bcrypt` (hash password)
  - `@nestjs/swagger` (API docs)
  - `class-validator`, `class-transformer` (DTO validation)
  - `@nestjs/config` (env management)
  - `dotenv-cli` (devDep — untuk load `.env.test` saat e2e)

#### [NEW] [.env](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/.env)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/blog_db"
JWT_SECRET="your-secret-key"
```

---

### 2. Prisma Setup

#### [NEW] [prisma/schema.prisma](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/prisma/schema.prisma)

- Define model `User` dan `Post` (schema di atas)
- Run `npx prisma migrate dev`

#### [NEW] [src/prisma/prisma.service.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/prisma/prisma.service.ts)

- Extend `PrismaClient`, implement `OnModuleInit`

#### [NEW] [src/prisma/prisma.module.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/prisma/prisma.module.ts)

- Global module, export `PrismaService`

---

### 3. Auth Module

#### [NEW] [src/auth/auth.module.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/auth/auth.module.ts)

- Import `JwtModule.register()`, `PassportModule`, `UsersModule`

#### [NEW] [src/auth/auth.service.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/auth/auth.service.ts)

- `register(dto)`: hash password → create user via Prisma
- `login(dto)`: find user → bcrypt compare → sign JWT

#### [NEW] [src/auth/auth.controller.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/auth/auth.controller.ts)

- `POST /auth/register` → call `authService.register()`
- `POST /auth/login` → call `authService.login()`

#### [NEW] [src/auth/jwt.strategy.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/auth/jwt.strategy.ts)

- Extract token dari Bearer header → validate → return `{ userId, email }`

#### [NEW] [src/auth/jwt-auth.guard.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/auth/jwt-auth.guard.ts)

- Extend `AuthGuard('jwt')` — untuk dipakai sebagai `@UseGuards(JwtAuthGuard)`

#### [NEW] DTOs: `register.dto.ts`, `login.dto.ts`

- Validation via `class-validator` (`@IsEmail()`, `@IsString()`, `@MinLength()`)

---

### 4. Users Module

#### [NEW] [src/users/users.service.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/users/users.service.ts)

- `findByEmail(email)` — untuk auth
- `findById(id)` — helper

#### [NEW] [src/users/users.module.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/users/users.module.ts)

- Export `UsersService`

---

### 5. Posts Module

#### [NEW] [src/posts/posts.controller.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/posts/posts.controller.ts)

- CRUD endpoints (lihat tabel API di atas)
- `@UseGuards(JwtAuthGuard)` di semua endpoint
- Ambil `userId` dari `@Request()` (dari JWT payload) untuk create post
- **Tidak ada ownership check** — semua user authenticated bisa CRUD semua post

#### [NEW] [src/posts/posts.service.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/posts/posts.service.ts)

- `create(userId, dto)`, `findAll()`, `findOne(id)`, `update(id, dto)`, `remove(id)`

#### [NEW] DTOs: `create-post.dto.ts`, `update-post.dto.ts`

---

### 6. Swagger + Global Setup

#### [MODIFY] [src/main.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/src/main.ts)

- `app.useGlobalPipes(new ValidationPipe())` — enable DTO validation
- Setup `SwaggerModule` + `DocumentBuilder` dengan Bearer auth
- Swagger UI available di `/api/docs`

---

### 7. E2E Testing

#### [NEW] [test/auth.e2e-spec.ts](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/test/auth.e2e-spec.ts)

- Test register, login, protected endpoint (dengan/tanpa token)

#### [NEW] [.env.test](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/.env.test)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/blog_db_test"
JWT_SECRET="test-secret-key"
```

- Script di `package.json`: `"test:e2e": "dotenv -e .env.test -- jest --config ./test/jest-e2e.json"`

---

### 8. Documentation

#### [NEW] [README.md](file:///c:/Users/ACER%20NITRO%205/OneDrive/Desktop/koding/dot-intern/README.md)

Isi:
- Deskripsi project
- Tech stack
- Cara setup & run
- **Penjelasan kenapa pakai Modular Architecture** (kriteria f)
- Link ke Swagger docs
- Cara run e2e test

---

## Verification Plan

### Automated Tests

```bash
# E2E test
npm run test:e2e
```

### Manual Verification

1. `npm run start:dev` → server jalan di `http://localhost:3000`
2. Buka `http://localhost:3000/api/docs` → Swagger UI muncul
3. Test flow via Swagger:
   - Register user
   - Login → copy token
   - Authorize di Swagger → create/read/update/delete post
4. Coba akses tanpa token → 401

---

## Open Questions

> [!IMPORTANT]
> 1. **PostgreSQL sudah terinstall?** Apakah kamu sudah punya PostgreSQL running di local? Kalau belum, kita bisa pakai Docker (`docker-compose`) atau switch ke SQLite untuk lebih simple.
Ya saya sudah punya postgresql di local. Silahkan cek menggunakan terminal
> 2. **Node.js version?** Pastikan Node.js >= 18 terinstall. Ya Silahkan cek menggunakan terminal
> 3. **Apakah perlu Docker Compose?** Untuk setup PostgreSQL + app, bisa dibuatkan `docker-compose.yml` supaya reviewer tinggal `docker compose up`. Atau cukup manual setup? Cukup manual setup saja.

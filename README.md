# Blog REST API

Simple REST API untuk blog sederhana (Users & Posts) dibangun dengan **NestJS**, **TypeScript**, **Prisma**, dan **PostgreSQL**.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS (TypeScript) |
| ORM | Prisma |
| Database | PostgreSQL |
| Authentication | JWT (passport-jwt) |
| Validation | class-validator |
| API Docs | Swagger / OpenAPI |
| Testing | Jest + Supertest (E2E) |

## Pattern Project: Modular Architecture

Project ini menggunakan **Modular Architecture**, yaitu pattern bawaan yang direkomendasikan oleh NestJS.

**Cara kerjanya:** Setiap fitur dipisahkan menjadi *module* tersendiri yang terdiri dari tiga lapisan:
- **Controller**: menerima HTTP request dan mengembalikan response
- **Service**: berisi business logic
- **Module**: menjadi "wadah" yang mendaftarkan controller dan service-nya

```
src/
├── prisma/     # Database connection (global)
├── auth/       # Register & Login + JWT
├── users/      # User data access (helper)
└── posts/      # CRUD Posts
```

**Kenapa pattern ini?**

1. **Separation of Concerns**  
setiap module punya tanggung jawab yang jelas dan tidak overlap satu sama lain.
2. **Scalable**  
ingin tambah fitur baru (misal: comments)? Tinggal buat module baru tanpa ubah yang sudah ada.
3. **Natural untuk NestJS**  
 ini adalah cara NestJS dirancang, sehingga tidak perlu belajar pattern eksternal. Dokumentasi, tutorial, dan komunitas NestJS semuanya mengacu pada pattern ini.
4. **Mudah dipahami** 
 structure folder mencerminkan fitur aplikasi, sehingga bisa langsung tahu "file apa ada di mana".

## Endpoint API

### Auth (Public)
| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/auth/register` | Register user baru |
| POST | `/auth/login` | Login, mendapat JWT token |

### Posts (Public)
| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/posts` | Ambil semua post (tanpa login) |
| GET | `/posts/:id` | Ambil satu post (tanpa login) |

### Posts (Protected, butuh JWT Bearer token)
| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/posts` | Buat post baru |
| PATCH | `/posts/:id` | Update post (hanya pemilik) |
| DELETE | `/posts/:id` | Hapus post (hanya pemilik) |

> **Authorization:** Endpoint `PATCH` dan `DELETE` memiliki ownership check artinya hanya pemilik post yang bisa mengubah atau menghapusnya. Jika bukan pemilik, API mengembalikan `403 Forbidden`.

## Setup & Cara Menjalankan

### Prerequisites
- Node.js >= 18
- PostgreSQL running di local

### 1. Clone & Install

```bash
git clone <repo-url>
cd dot-intern
npm install
```

### 2. Setup Environment

Copy file `.env` dan sesuaikan:

```bash
cp .env.example .env
```

Isi `.env`:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/blog_db"
JWT_SECRET="your-secret-key"
```

### 3. Setup Database

```bash
# Buat database di PostgreSQL
createdb blog_db

# Jalankan migration
npx prisma migrate dev
```

### 4. Jalankan Server

```bash
npm run start:dev
```

Server berjalan di: `http://localhost:3000`

### 5. API Documentation (Swagger)

Buka browser ke: **http://localhost:3000/api/docs**

Cara pakai:
1. `GET /posts` dan `GET /posts/:id` bisa langsung diakses tanpa login
2. Untuk create/update/delete, register dulu via `POST /auth/register`
3. Login via `POST /auth/login` → copy `access_token`
4. Klik tombol **Authorize** di Swagger → paste token
5. Endpoint `POST`, `PATCH`, `DELETE` posts sekarang bisa diakses

## Menjalankan E2E Test

```bash
# Buat test database dulu (sekali)
createdb blog_db_test

# Jalankan e2e test
npm run test:e2e
```

Test akan otomatis load `.env.test` (database terpisah dari dev).

### Test Cases yang Dicakup

| Test | Expected |
|---|---|
| `POST /auth/register` | 201  user terdaftar, password tidak ada di response |
| `POST /auth/login` | 200 mendapat `access_token` |
| `POST /posts` tanpa token | 401 Unauthorized |
| `POST /posts` dengan token valid | 201  post berhasil dibuat |
| `POST /posts` dengan token invalid | 401 Unauthorized |
| `GET /posts` tanpa token | 200  public endpoint |
| `PATCH /posts/:id` oleh user lain | 403 Forbidden bukan pemilik |
| `DELETE /posts/:id` oleh user lain | 403 Forbidden bukan pemilik |
| `PATCH /posts/:id` oleh pemilik | 200  berhasil update |
| `DELETE /posts/:id` oleh pemilik | 200  berhasil delete |

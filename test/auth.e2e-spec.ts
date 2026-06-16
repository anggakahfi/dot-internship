import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.test', override: true });

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import supertest from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const testUser = {
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  it('POST /auth/register → 201', () => {
    return supertest(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201)
      .expect((res) => {
        expect(res.body.message).toBe('User registered successfully');
        expect(res.body.user.email).toBe(testUser.email);
        expect(res.body.user.password).toBeUndefined();
      });
  });

  let accessToken: string;

  it('POST /auth/login → 200 + access_token', () => {
    return supertest(app.getHttpServer())
      .post('/auth/login')
      .send({ email: testUser.email, password: testUser.password })
      .expect(200)
      .expect((res) => {
        expect(res.body.access_token).toBeDefined();
        accessToken = res.body.access_token;
      });
  });

  it('POST /posts tanpa token → 401', () => {
    return supertest(app.getHttpServer())
      .post('/posts')
      .send({ title: 'Test Post', content: 'Content here' })
      .expect(401);
  });

  it('POST /posts dengan token valid → 201', () => {
    return supertest(app.getHttpServer())
      .post('/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Test Post', content: 'Content here' })
      .expect(201)
      .expect((res) => {
        expect(res.body.title).toBe('Test Post');
        expect(res.body.authorId).toBeDefined();
      });
  });

  it('POST /posts dengan token invalid → 401', () => {
    return supertest(app.getHttpServer())
      .post('/posts')
      .set('Authorization', 'Bearer invalid-token-xyz')
      .send({ title: 'Test Post', content: 'Content here' })
      .expect(401);
  });

  it('GET /posts tanpa token → 200 (public)', () => {
    return supertest(app.getHttpServer())
      .get('/posts')
      .expect(200);
  });

  let accessTokenB: string;
  let postId: number;

  it('POST /auth/register user B → 201', () => {
    return supertest(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'userb@example.com', password: 'password123', name: 'User B' })
      .expect(201);
  });

  it('POST /auth/login user B → 200', () => {
    return supertest(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'userb@example.com', password: 'password123' })
      .expect(200)
      .expect((res) => {
        accessTokenB = res.body.access_token;
      });
  });

  it('Ambil post ID dari GET /posts', () => {
    return supertest(app.getHttpServer())
      .get('/posts')
      .expect(200)
      .expect((res) => {
        expect(res.body.length).toBeGreaterThan(0);
        postId = res.body[0].id;
      });
  });

  it('PATCH /posts/:id oleh user lain → 403', () => {
    return supertest(app.getHttpServer())
      .patch(`/posts/${postId}`)
      .set('Authorization', `Bearer ${accessTokenB}`)
      .send({ title: 'Hacked by B!' })
      .expect(403);
  });

  it('DELETE /posts/:id oleh user lain → 403', () => {
    return supertest(app.getHttpServer())
      .delete(`/posts/${postId}`)
      .set('Authorization', `Bearer ${accessTokenB}`)
      .expect(403);
  });

  it('PATCH /posts/:id oleh pemilik → 200', () => {
    return supertest(app.getHttpServer())
      .patch(`/posts/${postId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Updated by owner' })
      .expect(200)
      .expect((res) => {
        expect(res.body.title).toBe('Updated by owner');
      });
  });

  it('DELETE /posts/:id oleh pemilik → 200', () => {
    return supertest(app.getHttpServer())
      .delete(`/posts/${postId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  });
});

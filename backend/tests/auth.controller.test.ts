// tests/auth.controller.test.ts
import request from 'supertest';
import app from '../src/index';
import { prisma } from '../src/services/prisma.service';

jest.mock('../src/services/prisma.service', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('POST /api/auth/register', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should register a new CLIENT user', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.user.create as jest.Mock).mockResolvedValue({
      id: 'user-1', email: 'test@test.com', name: 'Test', role: 'CLIENT',
      avatar: null, createdAt: new Date(),
    });

    const res = await request(app).post('/api/auth/register').send({
      email: 'test@test.com', password: 'password123', name: 'Test', role: 'CLIENT',
    });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body.user.email).toBe('test@test.com');
  });

  it('should return 409 if email already exists', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });

    const res = await request(app).post('/api/auth/register').send({
      email: 'existing@test.com', password: 'pass12345', name: 'User', role: 'CLIENT',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('вже існує');
  });
});

describe('POST /api/auth/login', () => {
  it('should return 401 for invalid credentials', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await request(app).post('/api/auth/login').send({
      email: 'notexist@test.com', password: 'wrong',
    });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/health', () => {
  it('should return health status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

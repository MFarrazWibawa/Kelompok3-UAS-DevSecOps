const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  checkConnection: jest.fn(),
  closePool: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');
const { signToken } = require('../src/services/authService');

describe('Auth, Health, and Metrics Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('returns 200 healthy when database is reachable', async () => {
      db.checkConnection.mockResolvedValueOnce(true);

      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('healthy');
      expect(res.body.dependencies.database).toBe('up');
    });

    it('returns 503 unhealthy when database check fails', async () => {
      db.checkConnection.mockResolvedValueOnce(false);

      const res = await request(app).get('/health');
      expect(res.status).toBe(503);
      expect(res.body.status).toBe('unhealthy');
    });

    it('returns 503 unhealthy when database throws an error', async () => {
      db.checkConnection.mockRejectedValueOnce(new Error('Connection refused'));

      const res = await request(app).get('/health');
      expect(res.status).toBe(503);
      expect(res.body.dependencies.database).toBe('down');
    });
  });

  describe('GET /metrics', () => {
    it('exposes Prometheus metrics in text format', async () => {
      const res = await request(app).get('/metrics');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/plain');
      expect(res.text).toContain('meetspace_');
      expect(res.text).toContain('http_requests_total');
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('registers a new user and returns JWT token', async () => {
      db.query
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: '11111111-1111-4111-8111-111111111111',
              name: 'Siti Aminah',
              email: 'siti@meetspace.id',
              role: 'user',
              department: 'DevOps',
              created_at: new Date().toISOString(),
            },
          ],
        });

      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Siti Aminah',
        email: 'siti@meetspace.id',
        password: 'Password123',
        department: 'DevOps',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('siti@meetspace.id');
    });

    it('rejects duplicate email with 409 conflict', async () => {
      db.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 'existing-id' }] });

      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Siti Aminah',
        email: 'siti@meetspace.id',
        password: 'Password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('rejects weak password with 400 validation error', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Budi',
        email: 'budi@example.com',
        password: 'weak',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('logs in with valid credentials', async () => {
      const hash = await bcrypt.hash('Password123', 4);
      db.query.mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Budi',
            email: 'budi@meetspace.id',
            password_hash: hash,
            role: 'user',
            department: 'Engineering',
            created_at: new Date().toISOString(),
          },
        ],
      });

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'budi@meetspace.id',
        password: 'Password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.password_hash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const hash = await bcrypt.hash('Password123', 4);
      db.query.mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'budi@meetspace.id',
            password_hash: hash,
          },
        ],
      });

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'budi@meetspace.id',
        password: 'WrongPassword1',
      });

      expect(res.status).toBe(401);
    });

    it('rejects unknown email with 401', async () => {
      db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'missing@meetspace.id',
        password: 'Password123',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns 401 when missing Authorization header', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns 401 when token is invalid', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('returns user profile when token is valid', async () => {
      const token = signToken({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'budi@meetspace.id',
        name: 'Budi',
        role: 'user',
        department: 'Engineering',
      });

      db.query.mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Budi',
            email: 'budi@meetspace.id',
            role: 'user',
            department: 'Engineering',
            created_at: new Date().toISOString(),
          },
        ],
      });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('budi@meetspace.id');
    });
  });

  describe('Unknown routes', () => {
    it('returns 404 for unknown endpoints', async () => {
      const res = await request(app).get('/api/v1/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });
});

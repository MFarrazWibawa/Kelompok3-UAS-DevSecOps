const request = require('supertest');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  checkConnection: jest.fn(),
  closePool: jest.fn(),
}));

const db = require('../src/config/db');
const app = require('../src/app');
const { signToken } = require('../src/services/authService');

const adminToken = signToken({
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  email: 'admin@meetspace.id',
  name: 'Admin',
  role: 'admin',
  department: 'IT',
});

const userToken = signToken({
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  email: 'user@meetspace.id',
  name: 'User',
  role: 'user',
  department: 'Product',
});

const roomId = '11111111-1111-4111-8111-111111111111';

describe('Rooms Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists rooms with optional filters', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: roomId, name: 'Ruang Garuda', code: 'MR-301', floor: 'Lantai 3', capacity: 20 }],
    });

    const res = await request(app)
      .get('/api/v1/rooms?search=Garuda&floor=Lantai%203&minCapacity=10&status=available')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('returns room detail with upcoming bookings', async () => {
    db.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: roomId, name: 'Ruang Garuda' }] })
      .mockResolvedValueOnce({ rows: [{ id: 'b1', title: 'Standup' }] });

    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.upcoming_bookings).toHaveLength(1);
  });

  it('returns 404 when room does not exist', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(404);
  });

  it('forbids non-admin user from creating a room', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'New Room', code: 'MR-999', floor: 'Lantai 9', capacity: 6 });

    expect(res.status).toBe(403);
  });

  it('allows admin to create a room', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: roomId, name: 'New Room', code: 'MR-999', floor: 'Lantai 9', capacity: 6 }],
      })
      .mockResolvedValueOnce({ rows: [{ total: 6 }] });

    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'New Room',
        code: 'MR-999',
        floor: 'Lantai 9',
        capacity: 6,
        facilities: ['TV', 'AC'],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('MR-999');
  });

  it('allows admin to update a room', async () => {
    db.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: roomId }] })
      .mockResolvedValueOnce({ rows: [{ id: roomId, name: 'Updated Room', status: 'maintenance' }] })
      .mockResolvedValueOnce({ rows: [{ total: 4 }] });

    const res = await request(app)
      .put(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Room', status: 'maintenance' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('maintenance');
  });

  it('rejects empty room update payload with 400', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: roomId }] });

    const res = await request(app)
      .put(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('allows admin to delete a room', async () => {
    db.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: roomId, code: 'MR-999' }] })
      .mockResolvedValueOnce({ rows: [{ total: 5 }] });

    const res = await request(app)
      .delete(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it('maps PostgreSQL unique violation error code to 409', async () => {
    const pgError = new Error('duplicate key');
    pgError.code = '23505';
    db.query.mockRejectedValueOnce(pgError);

    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Dup Room', code: 'MR-301', floor: 'Lantai 3', capacity: 8 });

    expect(res.status).toBe(409);
  });
});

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
const bookingId = '22222222-2222-4222-8222-222222222222';

describe('Bookings Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a booking successfully when room is available and no conflict', async () => {
    db.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: roomId, name: 'Ruang Garuda', capacity: 12, status: 'available' }],
      })
      .mockResolvedValueOnce({ rows: [] }) // conflict check
      .mockResolvedValueOnce({
        rows: [
          {
            id: bookingId,
            room_id: roomId,
            title: 'Kickoff Project',
            status: 'confirmed',
          },
        ],
      });

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        room_id: roomId,
        title: 'Kickoff Project',
        description: 'Initial sync',
        start_time: '2027-01-10T09:00:00.000Z',
        end_time: '2027-01-10T10:00:00.000Z',
        attendees: 6,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('confirmed');
  });

  it('rejects booking when overlapping with existing meeting', async () => {
    db.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: roomId, name: 'Ruang Garuda', capacity: 12, status: 'available' }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 'conflict-id', title: 'Existing Sync' }],
      });

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        room_id: roomId,
        title: 'Overlapping Meeting',
        start_time: '2027-01-10T09:30:00.000Z',
        end_time: '2027-01-10T10:30:00.000Z',
        attendees: 4,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKING_CONFLICT');
  });

  it('rejects booking when attendees exceed room capacity', async () => {
    db.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: roomId, name: 'Small Huddle', capacity: 4, status: 'available' }],
    });

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        room_id: roomId,
        title: 'Too Many People',
        start_time: '2027-01-10T09:00:00.000Z',
        end_time: '2027-01-10T10:00:00.000Z',
        attendees: 10,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CAPACITY_EXCEEDED');
  });

  it('rejects booking when room is in maintenance', async () => {
    db.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: roomId, name: 'Room B', capacity: 10, status: 'maintenance' }],
    });

    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        room_id: roomId,
        title: 'Test Meeting',
        start_time: '2027-01-10T09:00:00.000Z',
        end_time: '2027-01-10T10:00:00.000Z',
        attendees: 4,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ROOM_UNAVAILABLE');
  });

  it('rejects invalid time range (end before start)', async () => {
    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        room_id: roomId,
        title: 'Bad Time Range',
        start_time: '2027-01-10T12:00:00.000Z',
        end_time: '2027-01-10T10:00:00.000Z',
        attendees: 2,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lists bookings and schedule by date', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: bookingId, title: 'My Meeting' }] });
    const listRes = await request(app)
      .get('/api/v1/bookings?status=confirmed&date=2027-01-10')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);

    db.query.mockResolvedValueOnce({ rows: [{ id: bookingId, title: 'Daily Meeting' }] });
    const schedRes = await request(app)
      .get('/api/v1/bookings/schedule?date=2027-01-10')
      .set('Authorization', `Bearer ${userToken}`);
    expect(schedRes.status).toBe(200);
  });

  it('returns dashboard summary', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ total_rooms: 6, available_rooms: 5, maintenance_rooms: 1 }] })
      .mockResolvedValueOnce({
        rows: [{ bookings_today: 3, upcoming_bookings: 5, my_upcoming_bookings: 2, cancelled_bookings: 1 }],
      })
      .mockResolvedValueOnce({ rows: [{ occupied_now: 2 }] })
      .mockResolvedValueOnce({ rows: [{ id: bookingId, title: 'Review' }] });

    const res = await request(app)
      .get('/api/v1/bookings/summary')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.occupancy_rate).toBe(40);
  });

  it('updates booking owned by user', async () => {
    db.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [
          {
            id: bookingId,
            room_id: roomId,
            user_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            title: 'Old Title',
            description: '',
            start_time: '2027-01-10T09:00:00.000Z',
            end_time: '2027-01-10T10:00:00.000Z',
            attendees: 4,
            status: 'confirmed',
            room_capacity: 10,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // no conflict
      .mockResolvedValueOnce({ rows: [{ id: bookingId, title: 'New Title' }] });

    const res = await request(app)
      .put(`/api/v1/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'New Title', attendees: 6 });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New Title');
  });

  it('prevents non-owner non-admin from cancelling another user booking', async () => {
    db.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: bookingId, user_id: 'other-user-id', status: 'confirmed' }],
    });

    const res = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });

  it('allows admin to cancel any booking', async () => {
    db.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: bookingId, user_id: 'other-user-id', status: 'confirmed' }],
      })
      .mockResolvedValueOnce({ rows: [{ id: bookingId, status: 'cancelled' }] });

    const res = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
  });

  it('returns 409 when cancelling already cancelled booking', async () => {
    db.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: bookingId, user_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', status: 'cancelled' }],
    });

    const res = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(409);
  });
});

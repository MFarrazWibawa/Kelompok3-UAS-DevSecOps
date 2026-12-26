const db = require('../config/db');
const { AppError } = require('../utils/errors');
const { activeRoomsGauge } = require('../config/metrics');

async function refreshAvailableRoomsMetric() {
  try {
    const result = await db.query(
      `SELECT COUNT(*)::int AS total FROM rooms WHERE status = 'available'`
    );
    activeRoomsGauge.set(result.rows[0]?.total || 0);
  } catch {
    // Non-blocking metrics update
  }
}

async function listRooms(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    params.push(`%${filters.search}%`);
    conditions.push(`(r.name ILIKE $${params.length} OR r.code ILIKE $${params.length} OR r.description ILIKE $${params.length})`);
  }

  if (filters.floor) {
    params.push(filters.floor);
    conditions.push(`r.floor = $${params.length}`);
  }

  if (filters.minCapacity) {
    params.push(Number.parseInt(filters.minCapacity, 10));
    conditions.push(`r.capacity >= $${params.length}`);
  }

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`r.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await db.query(
    `SELECT r.id, r.name, r.code, r.floor, r.capacity, r.description, r.facilities,
            r.accent_color, r.status, r.created_at, r.updated_at,
            (
              SELECT COUNT(*)::int
              FROM bookings b
              WHERE b.room_id = r.id
                AND b.status = 'confirmed'
                AND b.end_time > NOW()
                AND DATE(b.start_time AT TIME ZONE 'UTC') = CURRENT_DATE
            ) AS bookings_today,
            EXISTS (
              SELECT 1
              FROM bookings b
              WHERE b.room_id = r.id
                AND b.status = 'confirmed'
                AND b.start_time <= NOW()
                AND b.end_time > NOW()
            ) AS is_occupied_now
     FROM rooms r
     ${whereClause}
     ORDER BY r.floor ASC, r.code ASC`,
    params
  );

  return result.rows;
}

async function getRoomById(roomId) {
  const roomResult = await db.query(
    `SELECT id, name, code, floor, capacity, description, facilities,
            accent_color, status, created_at, updated_at
     FROM rooms
     WHERE id = $1`,
    [roomId]
  );

  if (roomResult.rowCount === 0) {
    throw new AppError('Ruang meeting tidak ditemukan', 404, 'ROOM_NOT_FOUND');
  }

  const upcomingBookings = await db.query(
    `SELECT b.id, b.title, b.start_time, b.end_time, b.attendees, b.status,
            u.name AS organizer_name, u.department AS organizer_department
     FROM bookings b
     JOIN users u ON u.id = b.user_id
     WHERE b.room_id = $1
       AND b.status = 'confirmed'
       AND b.end_time >= NOW()
     ORDER BY b.start_time ASC
     LIMIT 20`,
    [roomId]
  );

  return {
    ...roomResult.rows[0],
    upcoming_bookings: upcomingBookings.rows,
  };
}

async function createRoom(data) {
  const result = await db.query(
    `INSERT INTO rooms (name, code, floor, capacity, description, facilities, accent_color, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, name, code, floor, capacity, description, facilities, accent_color, status, created_at, updated_at`,
    [
      data.name,
      data.code,
      data.floor,
      data.capacity,
      data.description || '',
      data.facilities || [],
      data.accent_color || '#4F46E5',
      data.status || 'available',
    ]
  );

  await refreshAvailableRoomsMetric();
  return result.rows[0];
}

async function updateRoom(roomId, data) {
  const existing = await db.query('SELECT id FROM rooms WHERE id = $1', [roomId]);
  if (existing.rowCount === 0) {
    throw new AppError('Ruang meeting tidak ditemukan', 404, 'ROOM_NOT_FOUND');
  }

  const allowedFields = [
    'name',
    'code',
    'floor',
    'capacity',
    'description',
    'facilities',
    'accent_color',
    'status',
  ];

  const setClauses = [];
  const params = [];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(data, field) && data[field] !== undefined) {
      params.push(data[field]);
      setClauses.push(`${field} = $${params.length}`);
    }
  }

  if (setClauses.length === 0) {
    throw new AppError('Tidak ada data yang diperbarui', 400, 'EMPTY_UPDATE');
  }

  params.push(roomId);
  const result = await db.query(
    `UPDATE rooms
     SET ${setClauses.join(', ')}, updated_at = NOW()
     WHERE id = $${params.length}
     RETURNING id, name, code, floor, capacity, description, facilities, accent_color, status, created_at, updated_at`,
    params
  );

  await refreshAvailableRoomsMetric();
  return result.rows[0];
}

async function deleteRoom(roomId) {
  const result = await db.query('DELETE FROM rooms WHERE id = $1 RETURNING id, code, name', [roomId]);
  if (result.rowCount === 0) {
    throw new AppError('Ruang meeting tidak ditemukan', 404, 'ROOM_NOT_FOUND');
  }
  await refreshAvailableRoomsMetric();
  return result.rows[0];
}

module.exports = {
  listRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  refreshAvailableRoomsMetric,
};

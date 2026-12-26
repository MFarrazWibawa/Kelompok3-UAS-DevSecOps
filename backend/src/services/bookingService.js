const db = require('../config/db');
const { AppError } = require('../utils/errors');
const { bookingsTotal } = require('../config/metrics');

async function hasConflict(roomId, startTime, endTime, excludeBookingId = null) {
  const params = [roomId, startTime, endTime];
  let excludeClause = '';

  if (excludeBookingId) {
    params.push(excludeBookingId);
    excludeClause = `AND id <> $${params.length}`;
  }

  const result = await db.query(
    `SELECT id, title, start_time, end_time
     FROM bookings
     WHERE room_id = $1
       AND status = 'confirmed'
       AND start_time < $3
       AND end_time > $2
       ${excludeClause}
     LIMIT 1`,
    params
  );

  return result.rows[0] || null;
}

async function listBookings({ user, scope = 'mine', status, roomId, date }) {
  const conditions = [];
  const params = [];

  if (scope !== 'all' || user.role !== 'admin') {
    params.push(user.id);
    conditions.push(`b.user_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`b.status = $${params.length}`);
  }

  if (roomId) {
    params.push(roomId);
    conditions.push(`b.room_id = $${params.length}`);
  }

  if (date) {
    params.push(date);
    conditions.push(`DATE(b.start_time AT TIME ZONE 'UTC') = $${params.length}::date`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await db.query(
    `SELECT b.id, b.room_id, b.user_id, b.title, b.description, b.start_time, b.end_time,
            b.attendees, b.status, b.created_at, b.updated_at,
            r.name AS room_name, r.code AS room_code, r.floor AS room_floor,
            r.capacity AS room_capacity, r.accent_color AS room_accent_color,
            u.name AS user_name, u.email AS user_email, u.department AS user_department
     FROM bookings b
     JOIN rooms r ON r.id = b.room_id
     JOIN users u ON u.id = b.user_id
     ${whereClause}
     ORDER BY b.start_time DESC`,
    params
  );

  return result.rows;
}

async function listScheduleByDate(dateStr) {
  const targetDate = dateStr || new Date().toISOString().slice(0, 10);
  const result = await db.query(
    `SELECT b.id, b.room_id, b.title, b.description, b.start_time, b.end_time,
            b.attendees, b.status,
            r.name AS room_name, r.code AS room_code, r.floor AS room_floor, r.accent_color AS room_accent_color,
            u.name AS organizer_name, u.department AS organizer_department
     FROM bookings b
     JOIN rooms r ON r.id = b.room_id
     JOIN users u ON u.id = b.user_id
     WHERE b.status = 'confirmed'
       AND DATE(b.start_time AT TIME ZONE 'UTC') = $1::date
     ORDER BY b.start_time ASC`,
    [targetDate]
  );

  return result.rows;
}

async function createBooking(data, user) {
  const roomResult = await db.query(
    'SELECT id, name, capacity, status FROM rooms WHERE id = $1',
    [data.room_id]
  );

  if (roomResult.rowCount === 0) {
    throw new AppError('Ruang meeting tidak ditemukan', 404, 'ROOM_NOT_FOUND');
  }

  const room = roomResult.rows[0];
  if (room.status !== 'available') {
    throw new AppError('Ruang sedang dalam pemeliharaan dan tidak dapat dipesan', 409, 'ROOM_UNAVAILABLE');
  }

  if (data.attendees > room.capacity) {
    throw new AppError(
      `Jumlah peserta (${data.attendees}) melebihi kapasitas ruang (${room.capacity} orang)`,
      400,
      'CAPACITY_EXCEEDED'
    );
  }

  const conflict = await hasConflict(data.room_id, data.start_time, data.end_time);
  if (conflict) {
    throw new AppError(
      `Jadwal bentrok dengan rapat "${conflict.title}"`,
      409,
      'BOOKING_CONFLICT',
      { conflictingBookingId: conflict.id }
    );
  }

  const result = await db.query(
    `INSERT INTO bookings (room_id, user_id, title, description, start_time, end_time, attendees, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed')
     RETURNING id, room_id, user_id, title, description, start_time, end_time, attendees, status, created_at, updated_at`,
    [
      data.room_id,
      user.id,
      data.title,
      data.description || '',
      data.start_time,
      data.end_time,
      data.attendees,
    ]
  );

  bookingsTotal.inc({ event: 'created' });
  return {
    ...result.rows[0],
    room_name: room.name,
  };
}

async function updateBooking(bookingId, data, user) {
  const existingResult = await db.query(
    `SELECT b.id, b.room_id, b.user_id, b.title, b.description, b.start_time, b.end_time,
            b.attendees, b.status, r.capacity AS room_capacity
     FROM bookings b
     JOIN rooms r ON r.id = b.room_id
     WHERE b.id = $1`,
    [bookingId]
  );

  if (existingResult.rowCount === 0) {
    throw new AppError('Booking tidak ditemukan', 404, 'BOOKING_NOT_FOUND');
  }

  const existing = existingResult.rows[0];
  if (existing.user_id !== user.id && user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin mengubah booking ini', 403, 'FORBIDDEN');
  }

  if (existing.status === 'cancelled') {
    throw new AppError('Booking yang sudah dibatalkan tidak dapat diubah', 409, 'BOOKING_CANCELLED');
  }

  const nextStart = data.start_time || existing.start_time;
  const nextEnd = data.end_time || existing.end_time;
  const nextAttendees = data.attendees ?? existing.attendees;

  if (new Date(nextEnd) <= new Date(nextStart)) {
    throw new AppError('Waktu selesai harus setelah waktu mulai', 400, 'INVALID_TIME_RANGE');
  }

  if (nextAttendees > existing.room_capacity) {
    throw new AppError(
      `Jumlah peserta (${nextAttendees}) melebihi kapasitas ruang (${existing.room_capacity} orang)`,
      400,
      'CAPACITY_EXCEEDED'
    );
  }

  const conflict = await hasConflict(existing.room_id, nextStart, nextEnd, existing.id);
  if (conflict) {
    throw new AppError(
      `Jadwal baru bentrok dengan rapat "${conflict.title}"`,
      409,
      'BOOKING_CONFLICT',
      { conflictingBookingId: conflict.id }
    );
  }

  const result = await db.query(
    `UPDATE bookings
     SET title = $1,
         description = $2,
         start_time = $3,
         end_time = $4,
         attendees = $5,
         updated_at = NOW()
     WHERE id = $6
     RETURNING id, room_id, user_id, title, description, start_time, end_time, attendees, status, created_at, updated_at`,
    [
      data.title ?? existing.title,
      data.description ?? existing.description,
      nextStart,
      nextEnd,
      nextAttendees,
      bookingId,
    ]
  );

  bookingsTotal.inc({ event: 'updated' });
  return result.rows[0];
}

async function cancelBooking(bookingId, user) {
  const existingResult = await db.query(
    'SELECT id, user_id, status FROM bookings WHERE id = $1',
    [bookingId]
  );

  if (existingResult.rowCount === 0) {
    throw new AppError('Booking tidak ditemukan', 404, 'BOOKING_NOT_FOUND');
  }

  const existing = existingResult.rows[0];
  if (existing.user_id !== user.id && user.role !== 'admin') {
    throw new AppError('Anda tidak memiliki izin membatalkan booking ini', 403, 'FORBIDDEN');
  }

  if (existing.status === 'cancelled') {
    throw new AppError('Booking sudah dibatalkan sebelumnya', 409, 'ALREADY_CANCELLED');
  }

  const result = await db.query(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING id, room_id, user_id, title, status, updated_at`,
    [bookingId]
  );

  bookingsTotal.inc({ event: 'cancelled' });
  return result.rows[0];
}

async function getDashboardSummary(user) {
  const [roomsStats, bookingStats, activeNow, upcomingList] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*)::int AS total_rooms,
         COUNT(*) FILTER (WHERE status = 'available')::int AS available_rooms,
         COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance_rooms
       FROM rooms`
    ),
    db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed' AND DATE(start_time AT TIME ZONE 'UTC') = CURRENT_DATE)::int AS bookings_today,
         COUNT(*) FILTER (WHERE status = 'confirmed' AND end_time >= NOW())::int AS upcoming_bookings,
         COUNT(*) FILTER (WHERE status = 'confirmed' AND user_id = $1 AND end_time >= NOW())::int AS my_upcoming_bookings,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_bookings
       FROM bookings`,
      [user.id]
    ),
    db.query(
      `SELECT COUNT(DISTINCT room_id)::int AS occupied_now
       FROM bookings
       WHERE status = 'confirmed'
         AND start_time <= NOW()
         AND end_time > NOW()`
    ),
    db.query(
      `SELECT b.id, b.title, b.start_time, b.end_time, b.attendees, b.status,
              r.name AS room_name, r.code AS room_code, r.floor AS room_floor, r.accent_color AS room_accent_color,
              u.name AS organizer_name
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN users u ON u.id = b.user_id
       WHERE b.status = 'confirmed'
         AND b.end_time >= NOW()
       ORDER BY b.start_time ASC
       LIMIT 6`
    ),
  ]);

  const rooms = roomsStats.rows[0];
  const bookings = bookingStats.rows[0];
  const occupiedNow = activeNow.rows[0]?.occupied_now || 0;
  const occupancyRate =
    rooms.available_rooms > 0
      ? Math.min(100, Math.round((occupiedNow / rooms.available_rooms) * 100))
      : 0;

  return {
    total_rooms: rooms.total_rooms,
    available_rooms: rooms.available_rooms,
    maintenance_rooms: rooms.maintenance_rooms,
    bookings_today: bookings.bookings_today,
    upcoming_bookings: bookings.upcoming_bookings,
    my_upcoming_bookings: bookings.my_upcoming_bookings,
    cancelled_bookings: bookings.cancelled_bookings,
    occupied_now: occupiedNow,
    occupancy_rate: occupancyRate,
    upcoming: upcomingList.rows,
  };
}

module.exports = {
  hasConflict,
  listBookings,
  listScheduleByDate,
  createBooking,
  updateBooking,
  cancelBooking,
  getDashboardSummary,
};

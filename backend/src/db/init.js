const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { pool, closePool } = require('../config/db');
const logger = require('../config/logger');

const SEED_ROOMS = [
  {
    name: 'Ruang Boardroom Garuda',
    code: 'MR-301',
    floor: 'Lantai 3',
    capacity: 20,
    description: 'Ruang rapat eksekutif dengan sistem konferensi video 4K dan meja panjang modular untuk presentasi direksi.',
    facilities: ['Smart TV 4K', 'Video Conference', 'Whiteboard', 'AC', 'Coffee Bar'],
    accent_color: '#4F46E5',
    status: 'available',
  },
  {
    name: 'Ruang Nusantara',
    code: 'MR-201',
    floor: 'Lantai 2',
    capacity: 12,
    description: 'Cocok untuk sprint planning, review produk, dan kolaborasi lintas divisi dengan pencahayaan alami.',
    facilities: ['Projector', 'Whiteboard', 'AC', 'HDMI / Wireless Cast'],
    accent_color: '#0EA5E9',
    status: 'available',
  },
  {
    name: 'Ruang Inovasi A',
    code: 'MR-202',
    floor: 'Lantai 2',
    capacity: 8,
    description: 'Ruang brainstorming tim teknis lengkap dengan papan kaca dan koneksi internet fiber khusus.',
    facilities: ['Smart TV 4K', 'Glass Whiteboard', 'AC', 'Power Strip'],
    accent_color: '#10B981',
    status: 'available',
  },
  {
    name: 'Ruang Huddle Fokus',
    code: 'MR-101',
    floor: 'Lantai 1',
    capacity: 4,
    description: 'Ruang kecil kedap suara untuk 1-on-1, wawancara kandidat, atau panggilan klien singkat.',
    facilities: ['Monitor 32"', 'Acoustic Panel', 'AC', 'Video Conference'],
    accent_color: '#F59E0B',
    status: 'available',
  },
  {
    name: 'Ruang Auditorium Mini',
    code: 'MR-401',
    floor: 'Lantai 4',
    capacity: 40,
    description: 'Ruang townhall dan workshop internal dengan audio surround dan panggung presentasi.',
    facilities: ['Dual Projector', 'Wireless Mic', 'Sound System', 'AC', 'Recording Cam'],
    accent_color: '#8B5CF6',
    status: 'available',
  },
  {
    name: 'Ruang Kolaborasi B',
    code: 'MR-302',
    floor: 'Lantai 3',
    capacity: 10,
    description: 'Sedang dalam kalibrasi perangkat audio dan upgrade layar sentuh interaktif.',
    facilities: ['Projector', 'Whiteboard', 'AC'],
    accent_color: '#64748B',
    status: 'maintenance',
  },
];

async function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  await pool.query(schemaSql);
  logger.info('Database schema verified');

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const userPassword = process.env.SEED_USER_PASSWORD || 'User@12345';

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(userPassword, 10);

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role, department)
     VALUES ($1, $2, $3, 'admin', 'IT & DevOpsSec')
     ON CONFLICT (email) DO NOTHING`,
    ['Admin MeetSpace', 'admin@meetspace.id', adminHash]
  );

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role, department)
     VALUES ($1, $2, $3, 'user', 'Product Engineering')
     ON CONFLICT (email) DO NOTHING`,
    ['Budi Santoso', 'budi@meetspace.id', userHash]
  );

  for (const room of SEED_ROOMS) {
    await pool.query(
      `INSERT INTO rooms (name, code, floor, capacity, description, facilities, accent_color, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (code) DO NOTHING`,
      [
        room.name,
        room.code,
        room.floor,
        room.capacity,
        room.description,
        room.facilities,
        room.accent_color,
        room.status,
      ]
    );
  }

  const bookingCountResult = await pool.query('SELECT COUNT(*)::int AS count FROM bookings');
  if (bookingCountResult.rows[0].count === 0) {
    const adminRow = await pool.query('SELECT id FROM users WHERE email = $1', ['admin@meetspace.id']);
    const budiRow = await pool.query('SELECT id FROM users WHERE email = $1', ['budi@meetspace.id']);
    const roomsResult = await pool.query('SELECT id, code FROM rooms');
    const roomMap = new Map(roomsResult.rows.map((r) => [r.code, r.id]));

    const now = new Date();
    const todayAt = (hour, minute = 0, dayOffset = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() + dayOffset);
      d.setHours(hour, minute, 0, 0);
      return d.toISOString();
    };

    const seedBookings = [
      {
        roomCode: 'MR-301',
        userId: adminRow.rows[0]?.id,
        title: 'Review Arsitektur DevSecOps Q1',
        description: 'Evaluasi hasil SonarQube Quality Gate, alert rules Prometheus, dan kesiapan demo UAS.',
        start: todayAt(9, 0),
        end: todayAt(10, 30),
        attendees: 12,
      },
      {
        roomCode: 'MR-201',
        userId: budiRow.rows[0]?.id,
        title: 'Sprint Planning Modul Booking',
        description: 'Breakdown tiket backend REST API, validasi konflik jadwal, dan pengujian integrasi.',
        start: todayAt(11, 0),
        end: todayAt(12, 30),
        attendees: 8,
      },
      {
        roomCode: 'MR-202',
        userId: budiRow.rows[0]?.id,
        title: 'Workshop Observability Grafana & ELK',
        description: 'Demo live dashboard metrik dan parsing log Nginx via Logstash Grok.',
        start: todayAt(14, 0),
        end: todayAt(15, 30),
        attendees: 7,
      },
      {
        roomCode: 'MR-101',
        userId: adminRow.rows[0]?.id,
        title: '1-on-1 Security Sign-off',
        description: 'Verifikasi rotasi secret Ansible Vault sebelum deploy ke production.',
        start: todayAt(16, 0),
        end: todayAt(17, 0),
        attendees: 2,
      },
      {
        roomCode: 'MR-401',
        userId: adminRow.rows[0]?.id,
        title: 'Townhall Presentasi Capstone NuTech',
        description: 'Gladi bersih presentasi pipeline CI/CD end-to-end bersama tim.',
        start: todayAt(10, 0, 1),
        end: todayAt(12, 0, 1),
        attendees: 28,
      },
    ];

    for (const item of seedBookings) {
      const roomId = roomMap.get(item.roomCode);
      if (roomId && item.userId) {
        await pool.query(
          `INSERT INTO bookings (room_id, user_id, title, description, start_time, end_time, attendees, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed')`,
          [roomId, item.userId, item.title, item.description, item.start, item.end, item.attendees]
        );
      }
    }
    logger.info('Sample bookings seeded');
  }

  logger.info('Database seed completed');
}

if (require.main === module) {
  initDatabase()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      logger.error('Database initialization failed', { error: err.message });
      await closePool();
      process.exit(1);
    });
}

module.exports = { initDatabase };

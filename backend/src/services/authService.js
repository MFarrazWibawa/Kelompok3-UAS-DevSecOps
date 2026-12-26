const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { config } = require('../config/env');
const { AppError } = require('../utils/errors');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department,
    created_at: row.created_at,
  };
}

async function register({ name, email, password, department }) {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw new AppError('Email sudah terdaftar', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash, role, department)
     VALUES ($1, $2, $3, 'user', $4)
     RETURNING id, name, email, role, department, created_at`,
    [name, email, passwordHash, department || 'General']
  );

  const user = sanitizeUser(result.rows[0]);
  const token = signToken(user);
  return { user, token };
}

async function login({ email, password }) {
  const result = await db.query(
    `SELECT id, name, email, password_hash, role, department, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (result.rowCount === 0) {
    throw new AppError('Email atau password salah', 401, 'INVALID_CREDENTIALS');
  }

  const row = result.rows[0];
  const validPassword = await bcrypt.compare(password, row.password_hash);
  if (!validPassword) {
    throw new AppError('Email atau password salah', 401, 'INVALID_CREDENTIALS');
  }

  const user = sanitizeUser(row);
  const token = signToken(user);
  return { user, token };
}

async function getProfile(userId) {
  const result = await db.query(
    `SELECT id, name, email, role, department, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (result.rowCount === 0) {
    throw new AppError('User tidak ditemukan', 404, 'USER_NOT_FOUND');
  }

  return sanitizeUser(result.rows[0]);
}

module.exports = {
  register,
  login,
  getProfile,
  signToken,
  sanitizeUser,
};

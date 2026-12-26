const { z } = require('zod');
const { AppError } = require('../utils/errors');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  email: z.string().trim().toLowerCase().email('Format email tidak valid').max(180),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(128)
    .regex(/[A-Z]/, 'Password harus mengandung minimal 1 huruf besar')
    .regex(/[0-9]/, 'Password harus mengandung minimal 1 angka'),
  department: z.string().trim().min(2).max(100).optional().default('General'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

const roomCreateSchema = z.object({
  name: z.string().trim().min(2, 'Nama ruang minimal 2 karakter').max(120),
  code: z.string().trim().toUpperCase().min(2).max(32),
  floor: z.string().trim().min(1).max(40),
  capacity: z.coerce.number().int().min(1).max(500),
  description: z.string().trim().max(1000).optional().default(''),
  facilities: z.array(z.string().trim().min(1).max(60)).optional().default([]),
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#4F46E5'),
  status: z.enum(['available', 'maintenance']).optional().default('available'),
});

const roomUpdateSchema = roomCreateSchema.partial();

const bookingCreateSchema = z
  .object({
    room_id: z.string().uuid('ID ruang tidak valid'),
    title: z.string().trim().min(3, 'Judul rapat minimal 3 karakter').max(180),
    description: z.string().trim().max(1000).optional().default(''),
    start_time: z.string().datetime({ offset: true, message: 'Waktu mulai harus format ISO 8601' }),
    end_time: z.string().datetime({ offset: true, message: 'Waktu selesai harus format ISO 8601' }),
    attendees: z.coerce.number().int().min(1, 'Minimal 1 peserta').max(500),
  })
  .refine((data) => new Date(data.end_time) > new Date(data.start_time), {
    message: 'Waktu selesai harus setelah waktu mulai',
    path: ['end_time'],
  });

const bookingUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    description: z.string().trim().max(1000).optional(),
    start_time: z.string().datetime({ offset: true }).optional(),
    end_time: z.string().datetime({ offset: true }).optional(),
    attendees: z.coerce.number().int().min(1).max(500).optional(),
  })
  .refine(
    (data) => {
      if (data.start_time && data.end_time) {
        return new Date(data.end_time) > new Date(data.start_time);
      }
      return true;
    },
    {
      message: 'Waktu selesai harus setelah waktu mulai',
      path: ['end_time'],
    }
  );

function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validasi input gagal', 400, 'VALIDATION_ERROR', details));
    }
    req.validatedBody = result.data;
    return next();
  };
}

module.exports = {
  registerSchema,
  loginSchema,
  roomCreateSchema,
  roomUpdateSchema,
  bookingCreateSchema,
  bookingUpdateSchema,
  validate,
};

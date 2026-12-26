const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const { validate, bookingCreateSchema, bookingUpdateSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/summary', authenticate, bookingController.summary);
router.get('/schedule', authenticate, bookingController.schedule);
router.get('/', authenticate, bookingController.list);
router.post('/', authenticate, validate(bookingCreateSchema), bookingController.create);
router.put('/:id', authenticate, validate(bookingUpdateSchema), bookingController.update);
router.patch('/:id/cancel', authenticate, bookingController.cancel);

module.exports = router;

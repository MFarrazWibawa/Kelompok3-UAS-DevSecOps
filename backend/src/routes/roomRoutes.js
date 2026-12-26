const express = require('express');
const roomController = require('../controllers/roomController');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate, roomCreateSchema, roomUpdateSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/', authenticate, roomController.list);
router.get('/:id', authenticate, roomController.getOne);
router.post('/', authenticate, requireRole('admin'), validate(roomCreateSchema), roomController.create);
router.put('/:id', authenticate, requireRole('admin'), validate(roomUpdateSchema), roomController.update);
router.delete('/:id', authenticate, requireRole('admin'), roomController.remove);

module.exports = router;

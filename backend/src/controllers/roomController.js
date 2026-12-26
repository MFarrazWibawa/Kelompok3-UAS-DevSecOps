const roomService = require('../services/roomService');

async function list(req, res, next) {
  try {
    const rooms = await roomService.listRooms({
      search: req.query.search,
      floor: req.query.floor,
      minCapacity: req.query.minCapacity,
      status: req.query.status,
    });
    res.status(200).json({ success: true, data: rooms });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const room = await roomService.getRoomById(req.params.id);
    res.status(200).json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const room = await roomService.createRoom(req.validatedBody);
    res.status(201).json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const room = await roomService.updateRoom(req.params.id, req.validatedBody);
    res.status(200).json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await roomService.deleteRoom(req.params.id);
    res.status(200).json({ success: true, data: deleted });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getOne, create, update, remove };

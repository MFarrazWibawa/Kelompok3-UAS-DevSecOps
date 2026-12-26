const bookingService = require('../services/bookingService');

async function list(req, res, next) {
  try {
    const bookings = await bookingService.listBookings({
      user: req.user,
      scope: req.query.scope,
      status: req.query.status,
      roomId: req.query.roomId,
      date: req.query.date,
    });
    res.status(200).json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function schedule(req, res, next) {
  try {
    const items = await bookingService.listScheduleByDate(req.query.date);
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

async function summary(req, res, next) {
  try {
    const data = await bookingService.getDashboardSummary(req.user);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const booking = await bookingService.createBooking(req.validatedBody, req.user);
    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const booking = await bookingService.updateBooking(req.params.id, req.validatedBody, req.user);
    res.status(200).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const result = await bookingService.cancelBooking(req.params.id, req.user);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, schedule, summary, create, update, cancel };

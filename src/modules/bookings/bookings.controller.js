'use strict';

const service = require('./bookings.service');

async function create(req, res) {
  const booking = await service.createBooking(req.user.user_id, {
    technicianServiceId: req.body.technician_service_id,
    bookingDate: req.body.booking_date,
    slot: req.body.slot,
    note: req.body.customer_note,
  });
  res.status(201).json({ success: true, data: { booking } });
}

async function list(req, res) {
  const result = await service.listMyBookings(req.user.user_id, req.query);
  res.json({ success: true, data: result });
}

async function detail(req, res) {
  const booking = await service.getMyBooking(req.user.user_id, Number(req.params.bookingId));
  res.json({ success: true, data: { booking } });
}

async function cancel(req, res) {
  const booking = await service.cancelMyBooking(
    req.user.user_id,
    Number(req.params.bookingId),
    req.body.reason,
  );
  res.json({ success: true, data: { booking } });
}

async function review(req, res) {
  const created = await service.createReview(
    req.user.user_id,
    Number(req.params.bookingId),
    { rating: req.body.rating, comment: req.body.comment },
  );
  res.status(201).json({ success: true, data: { review: created } });
}

module.exports = { create, list, detail, cancel, review };

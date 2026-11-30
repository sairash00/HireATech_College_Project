'use strict';

const service = require('./technician.service');

async function getProfile(req, res) {
  const profile = await service.getProfile(req.user.user_id);
  res.json({ success: true, data: { profile } });
}

async function updateProfile(req, res) {
  const profile = await service.updateProfile(req.user.user_id, {
    bio: req.body.bio,
    visitCharge: req.body.visit_charge,
  });
  res.json({ success: true, data: { profile } });
}

async function setCategories(req, res) {
  const categories = await service.setCategories(req.user.user_id, req.body.category_ids);
  res.json({ success: true, data: { categories } });
}

async function listServices(req, res) {
  const services = await service.listServices(req.user.user_id);
  res.json({ success: true, data: { services } });
}

async function addService(req, res) {
  const offered = await service.addService(req.user.user_id, {
    serviceId: req.body.service_id,
    price: req.body.price,
  });
  res.status(201).json({ success: true, data: { service: offered } });
}

async function updateService(req, res) {
  const offered = await service.updateService(
    req.user.user_id,
    Number(req.params.technicianServiceId),
    { price: req.body.price, isActive: req.body.is_active },
  );
  res.json({ success: true, data: { service: offered } });
}

async function removeService(req, res) {
  const result = await service.removeService(
    req.user.user_id,
    Number(req.params.technicianServiceId),
  );
  res.json({ success: true, data: result, message: 'Offering deactivated' });
}

async function getSchedule(req, res) {
  const schedule = await service.getSchedule(req.user.user_id);
  res.json({ success: true, data: { schedule } });
}

async function setSchedule(req, res) {
  const schedule = await service.setSchedule(req.user.user_id, req.body.schedule);
  res.json({ success: true, data: { schedule } });
}

async function listBookings(req, res) {
  const result = await service.listBookings(req.user.user_id, req.query);
  res.json({ success: true, data: result });
}

async function respond(req, res) {
  const booking = await service.respondToBooking(
    req.user.user_id,
    Number(req.params.bookingId),
    req.body.action,
  );
  res.json({ success: true, data: { booking } });
}

async function updateStatus(req, res) {
  const booking = await service.updateJobStatus(
    req.user.user_id,
    Number(req.params.bookingId),
    req.body.action,
  );
  res.json({ success: true, data: { booking } });
}

async function cancelBooking(req, res) {
  const booking = await service.cancelBooking(
    req.user.user_id,
    Number(req.params.bookingId),
    req.body.reason,
  );
  res.json({ success: true, data: { booking } });
}

async function getStats(req, res) {
  const stats = await service.getStats(req.user.user_id);
  res.json({ success: true, data: { stats } });
}

module.exports = {
  getProfile,
  updateProfile,
  setCategories,
  listServices,
  addService,
  updateService,
  removeService,
  getSchedule,
  setSchedule,
  listBookings,
  respond,
  updateStatus,
  cancelBooking,
  getStats,
};

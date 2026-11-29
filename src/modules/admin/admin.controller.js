'use strict';

const service = require('./admin.service');

// Users
async function listUsers(req, res) {
  const result = await service.listUsers(req.query);
  res.json({ success: true, data: result });
}

async function updateUserStatus(req, res) {
  const user = await service.updateUserStatus(
    req.user.user_id,
    Number(req.params.userId),
    req.body.status,
  );
  res.json({ success: true, data: { user } });
}

// Technicians
async function listTechnicians(req, res) {
  const result = await service.listTechnicians(req.query);
  res.json({ success: true, data: result });
}

async function setApproval(req, res) {
  const technician = await service.setTechnicianApproval(
    req.user.user_id,
    Number(req.params.technicianId),
    req.body.status,
  );
  res.json({ success: true, data: { technician } });
}

// Categories
async function listCategories(_req, res) {
  const categories = await service.listCategories();
  res.json({ success: true, data: { categories } });
}

async function createCategory(req, res) {
  const category = await service.createCategory({
    name: req.body.category_name,
    description: req.body.description,
  });
  res.status(201).json({ success: true, data: { category } });
}

async function updateCategory(req, res) {
  const category = await service.updateCategory(Number(req.params.categoryId), {
    name: req.body.category_name,
    description: req.body.description,
    isActive: req.body.is_active,
  });
  res.json({ success: true, data: { category } });
}

async function deleteCategory(req, res) {
  const result = await service.deleteCategory(Number(req.params.categoryId));
  res.json({ success: true, data: result, message: 'Category deactivated' });
}

// Services
async function listServices(req, res) {
  const services = await service.listServices(req.query);
  res.json({ success: true, data: { services } });
}

async function createService(req, res) {
  const created = await service.createService({
    categoryId: req.body.category_id,
    name: req.body.service_name,
    description: req.body.description,
  });
  res.status(201).json({ success: true, data: { service: created } });
}

async function updateService(req, res) {
  const updated = await service.updateService(Number(req.params.serviceId), {
    categoryId: req.body.category_id,
    name: req.body.service_name,
    description: req.body.description,
    isActive: req.body.is_active,
  });
  res.json({ success: true, data: { service: updated } });
}

async function deleteService(req, res) {
  const result = await service.deleteService(Number(req.params.serviceId));
  res.json({ success: true, data: result, message: 'Service deactivated' });
}

// Bookings
async function listBookings(req, res) {
  const result = await service.listBookings(req.query);
  res.json({ success: true, data: result });
}

async function cancelBooking(req, res) {
  const booking = await service.cancelBooking(
    req.user.user_id,
    Number(req.params.bookingId),
    req.body.reason,
  );
  res.json({ success: true, data: { booking } });
}

async function getStats(_req, res) {
  const stats = await service.getStats();
  res.json({ success: true, data: { stats } });
}

module.exports = {
  listUsers,
  updateUserStatus,
  listTechnicians,
  setApproval,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listServices,
  createService,
  updateService,
  deleteService,
  listBookings,
  cancelBooking,
  getStats,
};

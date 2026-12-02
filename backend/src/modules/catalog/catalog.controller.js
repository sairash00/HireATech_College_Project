'use strict';

const service = require('./catalog.service');

async function listAreas(_req, res) {
  const areas = await service.listAreas();
  res.json({ success: true, data: { areas } });
}

async function listCategories(_req, res) {
  const categories = await service.listCategories();
  res.json({ success: true, data: { categories } });
}

async function listServicesByCategory(req, res) {
  const services = await service.listServicesByCategory(Number(req.params.categoryId));
  res.json({ success: true, data: { services } });
}

async function searchTechnicians(req, res) {
  const result = await service.searchTechnicians(req.query);
  res.json({ success: true, data: result });
}

async function getTechnician(req, res) {
  const technician = await service.getTechnicianById(Number(req.params.technicianId));
  res.json({ success: true, data: { technician } });
}

module.exports = {
  listAreas,
  listCategories,
  listServicesByCategory,
  searchTechnicians,
  getTechnician,
};

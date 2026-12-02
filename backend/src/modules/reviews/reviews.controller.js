'use strict';

const service = require('./reviews.service');

async function listByTechnician(req, res) {
  const result = await service.listByTechnician(Number(req.params.technicianId), req.query);
  res.json({ success: true, data: result });
}

module.exports = { listByTechnician };

const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS, ALLOWED_VISIT_TYPES } = require('../models/Appointment');

function parseDateOnlyToUtcMidnight(rawDate) {
  if (typeof rawDate !== 'string' || !rawDate.trim()) {
    return null;
  }
  const datePart = rawDate.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return null;
  }
  const [year, month, day] = datePart.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }
  return utcDate;
}

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required',
    });
  }

  const parsedDate = parseDateOnlyToUtcMidnight(date);
  if (!parsedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid date in YYYY-MM-DD format is required',
    });
  }

  const now = new Date();
  const todayUtcMidnight = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  if (parsedDate < todayUtcMidnight) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`,
    });
  }

  req.normalizedDate = parsedDate;
  return next();
}

module.exports = validateAppointment;

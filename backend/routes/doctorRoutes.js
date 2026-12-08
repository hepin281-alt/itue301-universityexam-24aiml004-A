const express = require('express');
const Doctor = require('../models/Doctor');
const cache = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors, 60);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors,
    });
  })
);

// POST /api/v1/doctors (Admin)
router.post(
  '/',
  authGuard,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const { name, specialization, consultationFee, isAvailable } = req.body || {};
    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee,
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
    });
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      doctor,
    });
  })
);

// PATCH /api/v1/doctors/:id
router.patch(
  '/:id',
  authGuard,
  authorize('doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable =
      typeof req.body?.isAvailable === 'boolean'
        ? req.body.isAvailable
        : !doctor.isAvailable;

    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  })
);

module.exports = router;

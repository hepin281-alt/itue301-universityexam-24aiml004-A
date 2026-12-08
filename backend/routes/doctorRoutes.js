const express = require('express');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const cache = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const resolveDoctorForUser = require('../utils/resolveDoctor');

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

    if (req.user.role === 'doctor') {
      const ownProfile = await resolveDoctorForUser(req.user.id);
      if (!ownProfile || ownProfile._id.toString() !== doctor._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update your own availability',
        });
      }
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

// DELETE /api/v1/doctors/:id (Admin only)
router.delete(
  '/:id',
  authGuard,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const hasActiveAppointments = await Appointment.exists({
      doctorId: doctor._id,
      status: { $in: ['booked', 'checked-in', 'in-consultation'] },
    });

    if (hasActiveAppointments) {
      return res.status(409).json({
        success: false,
        message:
          'Cannot delete doctor with active appointments. Mark the doctor unavailable instead.',
      });
    }

    await doctor.deleteOne();
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor deleted successfully',
      id: doctor._id,
    });
  })
);

module.exports = router;

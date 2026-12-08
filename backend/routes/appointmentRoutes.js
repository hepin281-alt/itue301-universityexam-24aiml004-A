const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const asyncHandler = require('../utils/asyncHandler');
const resolveDoctorForUser = require('../utils/resolveDoctor');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// POST /api/v1/appointments
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  asyncHandler(async (req, res) => {
    const { doctorId, timeSlot } = req.body;
    const normalizedDate = req.normalizedDate;
    const visitType = req.resolvedVisitType;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'The selected doctor could not be found. Please select another doctor.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable',
      });
    }

    const existingBooking = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    let appointment;
    try {
      appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });
    } catch (err) {
      if (err.code === 11000 && err.keyPattern?.doctorId) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor',
        });
      }
      throw err;
    }

    await appointment.populate('doctorId', 'name specialization');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().slice(0, 10),
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  })
);

// GET /api/v1/appointments (Doctor sees own assigned appointments; Admin sees all)
router.get(
  '/',
  authGuard,
  authorize('doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const query = {};

    if (req.user.role === 'doctor') {
      const doctor = await resolveDoctorForUser(req.user.id);
      if (!doctor) {
        return res.status(403).json({
          success: false,
          message: 'No linked doctor profile found for this account',
        });
      }
      query.doctorId = doctor._id;
    }

    const appointments = await Appointment.find(query)
      .sort({ date: -1, timeSlot: 1, createdAt: -1 })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  })
);

// GET /api/v1/appointments/my
router.get(
  '/my',
  authGuard,
  authorize('patient'),
  asyncHandler(async (req, res) => {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  })
);

// PATCH /api/v1/appointments/:id/cancel
router.patch(
  '/:id/cancel',
  authGuard,
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status booked can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  })
);

// PATCH /api/v1/appointments/:id/status
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (req, res) => {
    const doctor = await resolveDoctorForUser(req.user.id);
    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: doctor profile not found',
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update your own assigned appointments',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment from status '${appointment.status}'`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus && requestedStatus !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: expected '${expectedNext}' after '${appointment.status}'`,
      });
    }

    appointment.status = expectedNext;
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  })
);

module.exports = router;

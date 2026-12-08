const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getAllAppointments,
  cancelAppointment,
  advanceAppointmentStatus,
} = require('../controllers/appointmentController');

const router = express.Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, createAppointment);
router.get('/my', authGuard, authorize('patient'), getMyAppointments);
router.get('/doctor', authGuard, authorize('doctor'), getDoctorAppointments);
router.get('/', authGuard, authorize('admin'), getAllAppointments);
router.patch('/:id/cancel', authGuard, cancelAppointment);
router.patch('/:id/status', authGuard, authorize('doctor'), advanceAppointmentStatus);

module.exports = router;

const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const {
  getDoctors,
  getMyDoctorProfile,
  toggleMyAvailability,
  createDoctor,
  updateDoctor,
} = require('../controllers/doctorController');

const router = express.Router();

router.get('/', getDoctors);
router.get('/me', authGuard, authorize('doctor'), getMyDoctorProfile);
router.patch('/me/availability', authGuard, authorize('doctor'), toggleMyAvailability);
router.post('/', authGuard, authorize('admin'), createDoctor);
router.patch('/:id', authGuard, authorize('admin'), updateDoctor);

module.exports = router;

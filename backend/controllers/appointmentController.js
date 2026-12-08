const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');
const resolveDoctorForUser = require('../utils/resolveDoctor');

const STATUS_SEQUENCE = ['booked', 'checked-in', 'in-consultation', 'completed'];

const generateAppointmentNo = () => {
  const timePart = Date.now().toString().slice(-6);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `MS${timePart}${randPart}`;
};

exports.createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const date = req.normalizedDate;
    const visitType = req.resolvedVisitType;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: `${doctor.name} is currently not available for appointments`,
      });
    }

    const existing = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Slot ${timeSlot} on ${date.toISOString().slice(0, 10)} is already booked for ${doctor.name}`,
      });
    }

    // Fee is always computed on the server, ignoring any client-supplied fee
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getDoctorAppointments = async (req, res, next) => {
  try {
    const doctorProfile = await resolveDoctorForUser(req.user.id);
    if (!doctorProfile) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctorProfile._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

exports.cancelAppointment = async (req, res, next) => {
  try {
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
        message: `Cannot cancel appointment with status '${appointment.status}'. Only 'booked' appointments can be cancelled`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

exports.advanceAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const doctorProfile = await resolveDoctorForUser(req.user.id);
    if (!doctorProfile || appointment.doctorId.toString() !== doctorProfile._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update appointments assigned to you',
      });
    }

    const currentIdx = STATUS_SEQUENCE.indexOf(appointment.status);
    if (currentIdx === -1 || currentIdx === STATUS_SEQUENCE.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Appointment status '${appointment.status}' cannot be advanced further`,
      });
    }

    const nextStatus = STATUS_SEQUENCE[currentIdx + 1];
    const requestedStatus = req.body?.status;

    if (requestedStatus !== undefined && requestedStatus !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Next allowed status is '${nextStatus}'`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

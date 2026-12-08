const Doctor = require('../models/Doctor');
const { doctorCache, DOCTORS_CACHE_KEY } = require('../cache/doctorCache');
const resolveDoctorForUser = require('../utils/resolveDoctor');

exports.getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getMyDoctorProfile = async (req, res, next) => {
  try {
    const doctor = await resolveDoctorForUser(req.user.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account',
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

exports.toggleMyAvailability = async (req, res, next) => {
  try {
    const doctor = await resolveDoctorForUser(req.user.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account',
      });
    }

    doctor.isAvailable =
      typeof req.body?.isAvailable === 'boolean'
        ? req.body.isAvailable
        : !doctor.isAvailable;

    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

exports.createDoctor = async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable, userId } = req.body || {};

    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee,
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
      userId: userId || null,
    });

    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const { name, specialization, consultationFee, isAvailable, userId } = req.body || {};
    const hasEditableField =
      name !== undefined ||
      specialization !== undefined ||
      consultationFee !== undefined ||
      isAvailable !== undefined ||
      userId !== undefined;

    if (!hasEditableField) {
      doctor.isAvailable = !doctor.isAvailable;
    } else {
      if (name !== undefined) doctor.name = name;
      if (specialization !== undefined) doctor.specialization = specialization;
      if (consultationFee !== undefined) doctor.consultationFee = consultationFee;
      if (typeof isAvailable === 'boolean') doctor.isAvailable = isAvailable;
      if (userId !== undefined) doctor.userId = userId || null;
    }

    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

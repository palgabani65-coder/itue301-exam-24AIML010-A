const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function resolveDoctorForUser(userId) {
  let doctor = await Doctor.findOne({ userId });
  if (doctor) return doctor;

  const user = await User.findById(userId).select('name');
  if (!user) return null;

  doctor = await Doctor.findOne({ name: user.name });
  return doctor;
}

module.exports = resolveDoctorForUser;

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  await Promise.all([
    User.deleteMany({}),
    Doctor.deleteMany({}),
    Appointment.deleteMany({}),
  ]);

  // Ensure partial unique compound index matches current schema definition
  await Appointment.syncIndexes();

  const patientPassword = await bcrypt.hash('patient123', 10);
  const doctorPassword = await bcrypt.hash('doctor123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  const [
    patientUser,
    ananyaUser,
    rohanUser,
    vikramUser,
    priyaUser,
  ] = await User.insertMany([
    {
      name: 'Pal Gabani',
      email: 'patient@medislot.in',
      password: patientPassword,
      phone: '9876543210',
      role: 'patient',
    },
    {
      name: 'Dr. Ananya Mehta',
      email: 'ananya@medislot.in',
      password: doctorPassword,
      phone: '9876501111',
      role: 'doctor',
    },
    {
      name: 'Dr. Rohan Kulkarni',
      email: 'rohan@medislot.in',
      password: doctorPassword,
      phone: '9876502222',
      role: 'doctor',
    },
    {
      name: 'Dr. Vikram Patel',
      email: 'vikram@medislot.in',
      password: doctorPassword,
      phone: '9876503333',
      role: 'doctor',
    },
    {
      name: 'Dr. Priya Nair',
      email: 'priya@medislot.in',
      password: doctorPassword,
      phone: '9876504444',
      role: 'doctor',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: adminPassword,
      phone: '9876509999',
      role: 'admin',
    },
  ]);

  const doctors = await Doctor.insertMany([
    {
      name: 'Dr. Ananya Mehta',
      specialization: 'Cardiology',
      consultationFee: 800,
      isAvailable: true,
      userId: ananyaUser._id,
    },
    {
      name: 'Dr. Rohan Kulkarni',
      specialization: 'Dermatology',
      consultationFee: 500,
      isAvailable: true,
      userId: rohanUser._id,
    },
    {
      name: 'Dr. Vikram Patel',
      specialization: 'Orthopedics',
      consultationFee: 600,
      isAvailable: false,
      userId: vikramUser._id,
    },
    {
      name: 'Dr. Priya Nair',
      specialization: 'Pediatrics',
      consultationFee: 450,
      isAvailable: true,
      userId: priyaUser._id,
    },
  ]);

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );

  await Appointment.insertMany([
    {
      appointmentNo: 'MS100001',
      patientId: patientUser._id,
      doctorId: doctors[1]._id,
      date: todayUtc,
      timeSlot: '09:00',
      visitType: 'video',
      fee: Math.round(doctors[1].consultationFee * 0.8),
      status: 'booked',
    },
    {
      appointmentNo: 'MS100002',
      patientId: patientUser._id,
      doctorId: doctors[0]._id,
      date: todayUtc,
      timeSlot: '09:30',
      visitType: 'in-person',
      fee: doctors[0].consultationFee,
      status: 'checked-in',
    },
    {
      appointmentNo: 'MS100003',
      patientId: patientUser._id,
      doctorId: doctors[3]._id,
      date: todayUtc,
      timeSlot: '10:00',
      visitType: 'video',
      fee: Math.round(doctors[3].consultationFee * 0.8),
      status: 'in-consultation',
    },
    {
      appointmentNo: 'MS100004',
      patientId: patientUser._id,
      doctorId: doctors[0]._id,
      date: todayUtc,
      timeSlot: '10:30',
      visitType: 'in-person',
      fee: doctors[0].consultationFee,
      status: 'completed',
    },
    {
      appointmentNo: 'MS100005',
      patientId: patientUser._id,
      doctorId: doctors[1]._id,
      date: todayUtc,
      timeSlot: '11:00',
      visitType: 'in-person',
      fee: doctors[1].consultationFee,
      status: 'cancelled',
    },
  ]);

  console.log(
    `Seeded ${doctors.length} doctors (1 unavailable), 6 users (1 patient, 4 doctors, 1 admin), and 5 sample appointments.`
  );
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

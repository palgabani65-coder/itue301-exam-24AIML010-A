require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const userRoutes = require('./routes/userRoutes');

// Register event listeners once at server startup
require('./listeners/reminderListener');

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/api/v1', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MediSlot API v1',
    endpoints: [
      'GET /api/v1/health',
      'POST /api/v1/auth/register',
      'POST /api/v1/auth/login',
      'GET /api/v1/doctors',
      'GET /api/v1/doctors/me',
      'PATCH /api/v1/doctors/me/availability',
      'POST /api/v1/doctors',
      'PATCH /api/v1/doctors/:id',
      'GET /api/v1/users',
      'GET /api/v1/appointments',
      'POST /api/v1/appointments',
      'GET /api/v1/appointments/my',
      'GET /api/v1/appointments/doctor',
      'PATCH /api/v1/appointments/:id/cancel',
      'PATCH /api/v1/appointments/:id/status',
    ],
  });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MediSlot API is running' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`MediSlot backend listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

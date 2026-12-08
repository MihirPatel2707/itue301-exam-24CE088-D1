require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

const DOCTORS_SEED = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Mehta',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: false,
  },
];

async function seed() {
  try {
    await connectDB();

    await Doctor.deleteMany({});
    const insertedDoctors = await Doctor.insertMany(DOCTORS_SEED);
    console.log(`Seeded ${insertedDoctors.length} doctors (1 unavailable).`);

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.in' },
      {
        name: 'Mihir Patel',
        email: 'patient@medislot.in',
        password: patientPassword,
        phone: '9876543210',
        role: 'patient',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.in' },
      {
        name: 'Dr. Ananya Sharma',
        email: 'doctor@medislot.in',
        password: doctorPassword,
        phone: '9876501234',
        role: 'doctor',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log('Seeded patient (patient@medislot.in / Patient@123) and doctor (doctor@medislot.in / Doctor@123).');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();

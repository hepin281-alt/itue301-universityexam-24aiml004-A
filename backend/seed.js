const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Shah',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: false,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in .env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  let primaryDoctor = null;
  for (const docData of SEED_DOCTORS) {
    const savedDoc = await Doctor.findOneAndUpdate(
      { name: docData.name },
      docData,
      { upsert: true, new: true, runValidators: true }
    );
    if (docData.name === 'Dr. Ananya Mehta') {
      primaryDoctor = savedDoc;
    }
  }

  const doctorPassword = await bcrypt.hash('Doctor@123', 10);
  await User.findOneAndUpdate(
    { email: 'doctor@medislot.com' },
    {
      name: 'Dr. Ananya Mehta',
      email: 'doctor@medislot.com',
      password: doctorPassword,
      phone: '9876543210',
      role: 'doctor',
      doctorId: primaryDoctor ? primaryDoctor._id : null,
    },
    { upsert: true, new: true, runValidators: true }
  );

  const patientPassword = await bcrypt.hash('Patient@123', 10);
  await User.findOneAndUpdate(
    { email: 'patient@medislot.com' },
    {
      name: 'Aarav Joshi',
      email: 'patient@medislot.com',
      password: patientPassword,
      phone: '9123456780',
      role: 'patient',
    },
    { upsert: true, new: true, runValidators: true }
  );

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  await User.findOneAndUpdate(
    { email: 'admin@medislot.com' },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.com',
      password: adminPassword,
      phone: '9998887776',
      role: 'admin',
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log('Seeded 4 doctors (1 unavailable), 1 doctor user, 1 patient user, and 1 admin user.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

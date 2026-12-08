const User = require('../models/User');
const Doctor = require('../models/Doctor');

async function resolveDoctorForUser(userId) {
  const user = await User.findById(userId).select('name role doctorId');
  if (!user || user.role !== 'doctor') {
    return null;
  }

  if (user.doctorId) {
    const linked = await Doctor.findById(user.doctorId);
    if (linked) return linked;
  }

  return Doctor.findOne({ name: user.name });
}

module.exports = resolveDoctorForUser;

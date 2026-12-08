export const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

export const INITIAL_DOCTORS = [
  {
    _id: 'doc-ananya',
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    _id: 'doc-rohan',
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    _id: 'doc-kavita',
    name: 'Dr. Kavita Shah',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: false,
  },
  {
    _id: 'doc-vikram',
    name: 'Dr. Vikram Desai',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
];

function getRelativeIsoDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const INITIAL_APPOINTMENTS = [
  {
    _id: 'appt-101',
    appointmentNo: 'MS17967101',
    doctorId: {
      _id: 'doc-ananya',
      name: 'Dr. Ananya Mehta',
      specialization: 'Cardiology',
    },
    date: getRelativeIsoDate(2),
    timeSlot: '10:00',
    visitType: 'video',
    fee: 640,
    status: 'booked',
  },
  {
    _id: 'appt-102',
    appointmentNo: 'MS17967088',
    doctorId: {
      _id: 'doc-rohan',
      name: 'Dr. Rohan Patel',
      specialization: 'Dermatology',
    },
    date: getRelativeIsoDate(0),
    timeSlot: '11:30',
    visitType: 'in-person',
    fee: 500,
    status: 'checked-in',
  },
  {
    _id: 'appt-103',
    appointmentNo: 'MS17966942',
    doctorId: {
      _id: 'doc-vikram',
      name: 'Dr. Vikram Desai',
      specialization: 'General Medicine',
    },
    date: getRelativeIsoDate(-4),
    timeSlot: '09:30',
    visitType: 'in-person',
    fee: 400,
    status: 'completed',
  },
];

export const INITIAL_ACTIVITY = [
  {
    id: 'act-1',
    title: 'Video consultation scheduled with Dr. Ananya Mehta',
    timestamp: 'Today, 09:15 AM',
    type: 'booked',
  },
  {
    id: 'act-2',
    title: 'Checked in at reception for Dr. Rohan Patel',
    timestamp: 'Today, 11:10 AM',
    type: 'checked-in',
  },
  {
    id: 'act-3',
    title: 'Completed general health checkup with Dr. Vikram Desai',
    timestamp: '4 days ago',
    type: 'completed',
  },
];

/**
 * Temporary frontend-only data store for Phase 03 before backend API integration.
 * Kept isolated from production API client logic.
 */
let appointmentsStore = [...INITIAL_APPOINTMENTS];
let activityStore = [...INITIAL_ACTIVITY];

export function calculatePayableFee(consultationFee, visitType) {
  if (!consultationFee || Number.isNaN(Number(consultationFee))) {
    return 0;
  }
  const baseFee = Number(consultationFee);
  return visitType === 'video' ? Math.round(baseFee * 0.8) : baseFee;
}

export function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function getMockDoctors() {
  return [...INITIAL_DOCTORS];
}

export function getMockAppointments() {
  return [...appointmentsStore];
}

export function getMockRecentActivity() {
  return [...activityStore];
}

export function createMockAppointment({ doctorId, date, timeSlot, visitType }) {
  const doctor = INITIAL_DOCTORS.find((doc) => doc._id === doctorId);
  if (!doctor || !doctor.isAvailable) {
    throw new Error('Selected doctor is unavailable for booking.');
  }

  const clash = appointmentsStore.find(
    (appt) =>
      appt.doctorId?._id === doctorId &&
      String(appt.date).slice(0, 10) === String(date).slice(0, 10) &&
      appt.timeSlot === timeSlot &&
      appt.status !== 'cancelled'
  );

  if (clash) {
    throw new Error('This time slot is already booked for the selected doctor.');
  }

  const fee = calculatePayableFee(doctor.consultationFee, visitType);
  const appointmentNo = `MS${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;

  const newAppointment = {
    _id: `appt-${Date.now()}`,
    appointmentNo,
    doctorId: {
      _id: doctor._id,
      name: doctor.name,
      specialization: doctor.specialization,
    },
    date,
    timeSlot,
    visitType,
    fee,
    status: 'booked',
  };

  appointmentsStore = [newAppointment, ...appointmentsStore];
  activityStore = [
    {
      id: `act-${Date.now()}`,
      title: `Booked ${visitType} slot (${timeSlot}) with ${doctor.name}`,
      timestamp: 'Just now',
      type: 'booked',
    },
    ...activityStore,
  ];

  return newAppointment;
}

export function cancelMockAppointment(appointmentNo) {
  appointmentsStore = appointmentsStore.map((appt) =>
    appt.appointmentNo === appointmentNo && appt.status === 'booked'
      ? { ...appt, status: 'cancelled' }
      : appt
  );
  activityStore = [
    {
      id: `act-${Date.now()}`,
      title: `Cancelled appointment ${appointmentNo}`,
      timestamp: 'Just now',
      type: 'cancelled',
    },
    ...activityStore,
  ];
  return [...appointmentsStore];
}

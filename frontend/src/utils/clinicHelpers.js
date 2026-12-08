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

export const ALLOWED_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

export const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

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

export function filterAppointments(
  appointments,
  statusFilter = 'All',
  visitTypeFilter = 'All'
) {
  return appointments.filter(
    (appt) =>
      (statusFilter === 'All' || appt.status === statusFilter) &&
      (visitTypeFilter === 'All' || appt.visitType === visitTypeFilter)
  );
}

export function getDoctorInitials(name = '') {
  const cleaned = String(name)
    .replace(/^Dr\.?\s+/i, '')
    .trim();
  if (!cleaned) return 'DR';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatLongDate(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getLocalTodayYmd() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getAppointmentYmd(dateValue) {
  if (!dateValue) return '';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

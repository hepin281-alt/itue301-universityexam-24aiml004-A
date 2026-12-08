import React from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Video,
  Building2,
} from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { formatLongDate, getDoctorInitials } from '../../utils/clinicHelpers';

export function AppointmentConfirmation({
  appointment,
  onViewAppointments,
  onBackToDashboard,
  onBookAnother,
}) {
  const doctorName = appointment.doctorId?.name || appointment.doctorName || 'Doctor';
  const specialization =
    appointment.doctorId?.specialization || appointment.specialization || '';
  const initials = getDoctorInitials(doctorName);
  const visitLabel =
    appointment.visitType === 'video' ? 'Video Consultation' : 'In-person Consultation';

  return (
    <section
      className="confirm-screen-wrap"
      aria-labelledby="confirm-heading"
      role="status"
      aria-live="polite"
    >
      <div className="ms-card confirm-card">
        <div className="confirm-icon-circle" aria-hidden="true">
          <CheckCircle2 size={36} />
        </div>

        <h2 id="confirm-heading" className="confirm-title">
          Appointment Confirmed!
        </h2>
        <p className="confirm-subtitle">
          Your appointment has been successfully booked.
        </p>

        <div className="confirm-number-box">
          <span className="confirm-number-label">APPOINTMENT NUMBER</span>
          <strong className="confirm-number-value">{appointment.appointmentNo}</strong>
        </div>

        <div className="confirm-doctor-banner">
          <span className="doctor-initials-avatar" aria-hidden="true">
            {initials}
          </span>
          <div style={{ textAlign: 'left' }}>
            <p style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>{doctorName}</p>
            {specialization && (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                {specialization}
              </p>
            )}
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <Badge variant="blue">BOOKED</Badge>
          </div>
        </div>

        <dl className="confirm-details-list">
          <div className="summary-row">
            <dt>
              <Calendar size={15} aria-hidden="true" />
              <span>Date</span>
            </dt>
            <dd>{formatLongDate(appointment.date)}</dd>
          </div>
          <div className="summary-row">
            <dt>
              <Clock size={15} aria-hidden="true" />
              <span>Time</span>
            </dt>
            <dd>{appointment.timeSlot}</dd>
          </div>
          <div className="summary-row">
            <dt>
              {appointment.visitType === 'video' ? (
                <Video size={15} aria-hidden="true" />
              ) : (
                <Building2 size={15} aria-hidden="true" />
              )}
              <span>Visit Type</span>
            </dt>
            <dd>{visitLabel}</dd>
          </div>
          <div
            className="summary-row"
            style={{ borderBottom: 'none', paddingBottom: 0, fontSize: 'var(--text-base)' }}
          >
            <dt style={{ fontWeight: 600, color: 'var(--color-text)' }}>Payable Amount</dt>
            <dd style={{ fontSize: 'var(--text-xl)', color: 'var(--color-primary)' }}>
              ₹{appointment.fee}
            </dd>
          </div>
        </dl>

        <div className="confirm-actions">
          <Button
            variant="primary"
            size="lg"
            className="confirm-primary-btn"
            icon={<ClipboardList size={18} />}
            onClick={onViewAppointments}
          >
            View My Appointments
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="confirm-secondary-btn"
            icon={<LayoutDashboard size={18} />}
            onClick={onBackToDashboard}
          >
            Back to Dashboard
          </Button>
        </div>

        {typeof onBookAnother === 'function' && (
          <button
            type="button"
            className="confirm-reset-link"
            onClick={onBookAnother}
          >
            Book another appointment
          </button>
        )}
      </div>
    </section>
  );
}

export default AppointmentConfirmation;

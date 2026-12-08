import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck2,
  Video,
  Building2,
} from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import AppointmentConfirmation from '../components/clinic/AppointmentConfirmation';
import { useAuth } from '../context/AuthContext';
import {
  bookAppointmentApi,
  fetchDoctors,
  fetchMyAppointmentsApi,
} from '../services/apiClient';
import {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
  calculatePayableFee,
  formatLongDate,
  getDoctorInitials,
} from '../utils/clinicHelpers';

function getTodayIsoDate() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token, logout } = useAuth();

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayIso);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedConfirmation, setBookedConfirmation] = useState(null);

  const isSubmittingRef = useRef(false);
  const doctorRef = useRef(null);
  const dateRef = useRef(null);
  const slotRef = useRef(null);

  const loadDoctors = useCallback(async ({ preserveSelection = false } = {}) => {
    setLoadingDoctors(true);
    setDoctorsError('');
    try {
      const res = await fetchDoctors();
      const list = res.doctors || [];
      setDoctors(list);

      if (!preserveSelection) {
        const requested = searchParams.get('doctorId');
        const requestedDoc = list.find(
          (d) => d._id === requested && d.isAvailable
        );
        const firstAvailable = list.find((d) => d.isAvailable);
        setDoctorId(requestedDoc?._id || firstAvailable?._id || '');
      }
    } catch (err) {
      setDoctorsError(err.message || 'Unable to load available doctors.');
    } finally {
      setLoadingDoctors(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  // Derived during render: never stored in separate state
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const baseFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee = selectedDoctor
    ? calculatePayableFee(baseFee, visitType)
    : 0;
  const videoDiscount = visitType === 'video' ? baseFee - payableFee : 0;

  function validateForm(values = { doctorId, date, timeSlot, visitType }) {
    const errors = {};
    const chosenDoctor = doctors.find((doc) => doc._id === values.doctorId);

    if (!chosenDoctor) {
      errors.doctorId = 'Please select a doctor.';
    } else if (!chosenDoctor.isAvailable) {
      errors.doctorId = 'Selected doctor is currently unavailable.';
    }

    if (!values.date) {
      errors.date = 'Please choose an appointment date.';
    } else if (values.date < todayIso) {
      errors.date = 'Appointment date cannot be in the past.';
    }

    if (!ALLOWED_TIME_SLOTS.includes(values.timeSlot)) {
      errors.timeSlot = 'Please select a valid clinic time slot.';
    }

    if (!ALLOWED_VISIT_TYPES.includes(values.visitType)) {
      errors.visitType = 'Please select in-person or video visit.';
    }

    return errors;
  }

  function handleFieldBlur(fieldName) {
    const errors = validateForm();
    setFieldErrors((prev) => ({
      ...prev,
      [fieldName]: errors[fieldName] || '',
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    setSubmitError('');

    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      if (errors.doctorId && doctorRef.current) {
        doctorRef.current.focus();
      } else if (errors.date && dateRef.current) {
        dateRef.current.focus();
      } else if (errors.timeSlot && slotRef.current) {
        slotRef.current.focus();
      }
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await bookAppointmentApi(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedConfirmation({
        ...res.appointment,
        doctorName: res.appointment?.doctorId?.name || selectedDoctor?.name || 'Doctor',
        specialization:
          res.appointment?.doctorId?.specialization || selectedDoctor?.specialization || '',
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (err.isTimeout) {
        try {
          const myRes = await fetchMyAppointmentsApi(token);
          const matched = (myRes.appointments || []).find(
            (appt) =>
              (appt.doctorId?._id || appt.doctorId) === doctorId &&
              String(appt.date).slice(0, 10) === date &&
              appt.timeSlot === timeSlot &&
              appt.status === 'booked'
          );
          if (matched) {
            setBookedConfirmation({
              ...matched,
              doctorName: matched.doctorId?.name || selectedDoctor?.name || 'Doctor',
              specialization:
                matched.doctorId?.specialization || selectedDoctor?.specialization || '',
            });
            return;
          }
          setSubmitError(
            'The booking request timed out. We verified your appointments and no duplicate booking was created. Please try again.'
          );
        } catch (reconcileErr) {
          if (reconcileErr.status === 401) {
            logout();
            navigate('/');
            return;
          }
          setSubmitError(
            'Something went wrong while checking your booking status. Please inspect My Appointments before retrying.'
          );
        }
        return;
      }

      if (err.status === 409) {
        setSubmitError(
          'This time slot is no longer available. Please select another time.'
        );
        loadDoctors({ preserveSelection: true });
      } else if (err.status === 404) {
        setSubmitError(
          'The selected doctor could not be found. Please select another doctor.'
        );
        loadDoctors({ preserveSelection: false });
      } else if (err.status === 400) {
        setSubmitError(err.message || 'Please review the selected appointment details.');
      } else {
        setSubmitError(
          'Something went wrong while booking your appointment. Please try again.'
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (bookedConfirmation) {
    return (
      <AppointmentConfirmation
        appointment={bookedConfirmation}
        onViewAppointments={() => navigate('/my-appointments')}
        onBackToDashboard={() => navigate('/dashboard')}
        onBookAnother={() => {
          setBookedConfirmation(null);
          setSubmitError('');
        }}
      />
    );
  }

  return (
    <>
      <section className="hero-banner" aria-labelledby="booking-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <Badge variant="blue">Smart Scheduling</Badge>
          <Badge variant="purple">20% Off Video Visits</Badge>
        </div>
        <h1 id="booking-heading">Book an Appointment</h1>
        <p style={{ color: 'var(--color-text-secondary)', maxWidth: '60ch' }}>
          Choose your specialist, preferred date, and clinic time slot. The final payable fee
          is verified and calculated securely by the server.
        </p>
      </section>

      {loadingDoctors ? (
        <Card>
          <div style={{ padding: '28px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading doctors..." />
          </div>
        </Card>
      ) : doctorsError ? (
        <Card>
          <div className="alert-banner error" role="alert">
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{doctorsError}</span>
          </div>
        </Card>
      ) : (
        <div className="booking-layout">
          <Card
            title="Appointment Details"
            subtitle="All fields are required to confirm your clinic slot"
          >
            <form
              onSubmit={handleSubmit}
              noValidate
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {submitError && (
                <div className="alert-banner error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="ms-field">
                <label className="ms-label" htmlFor="booking-doctor">
                  Doctor <span aria-hidden="true" style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <select
                  ref={doctorRef}
                  id="booking-doctor"
                  name="doctorId"
                  className="ms-select"
                  value={doctorId}
                  disabled={submitting}
                  aria-invalid={fieldErrors.doctorId ? 'true' : undefined}
                  aria-describedby={fieldErrors.doctorId ? 'doctor-error' : undefined}
                  onChange={(e) => {
                    setDoctorId(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, doctorId: '' }));
                    setSubmitError('');
                  }}
                  onBlur={() => handleFieldBlur('doctorId')}
                  required
                >
                  <option value="">Select a doctor</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors.doctorId && (
                  <span id="doctor-error" className="ms-field-error" role="alert">
                    {fieldErrors.doctorId}
                  </span>
                )}
              </div>

              <div className="grid-2">
                <div className="ms-field">
                  <label className="ms-label" htmlFor="booking-date">
                    Appointment Date{' '}
                    <span aria-hidden="true" style={{ color: 'var(--color-danger)' }}>*</span>
                  </label>
                  <input
                    ref={dateRef}
                    id="booking-date"
                    name="date"
                    type="date"
                    min={todayIso}
                    className="ms-input"
                    value={date}
                    disabled={submitting}
                    aria-invalid={fieldErrors.date ? 'true' : undefined}
                    aria-describedby={fieldErrors.date ? 'date-error' : undefined}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, date: '' }));
                      setSubmitError('');
                    }}
                    onBlur={() => handleFieldBlur('date')}
                    required
                  />
                  {fieldErrors.date && (
                    <span id="date-error" className="ms-field-error" role="alert">
                      {fieldErrors.date}
                    </span>
                  )}
                </div>

                <div className="ms-field">
                  <label className="ms-label" htmlFor="booking-slot">
                    Time Slot <span aria-hidden="true" style={{ color: 'var(--color-danger)' }}>*</span>
                  </label>
                  <select
                    ref={slotRef}
                    id="booking-slot"
                    name="timeSlot"
                    className="ms-select"
                    value={timeSlot}
                    disabled={submitting}
                    aria-invalid={fieldErrors.timeSlot ? 'true' : undefined}
                    aria-describedby={fieldErrors.timeSlot ? 'slot-error' : undefined}
                    onChange={(e) => {
                      setTimeSlot(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, timeSlot: '' }));
                      setSubmitError('');
                    }}
                    onBlur={() => handleFieldBlur('timeSlot')}
                    required
                  >
                    {ALLOWED_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.timeSlot && (
                    <span id="slot-error" className="ms-field-error" role="alert">
                      {fieldErrors.timeSlot}
                    </span>
                  )}
                </div>
              </div>

              <fieldset className="ms-fieldset" disabled={submitting}>
                <legend>
                  Visit Type <span aria-hidden="true" style={{ color: 'var(--color-danger)' }}>*</span>
                </legend>
                <div className="visit-type-grid">
                  <label
                    htmlFor="visit-in-person"
                    className={`visit-option ${visitType === 'in-person' ? 'is-selected' : ''}`.trim()}
                  >
                    <input
                      id="visit-in-person"
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => {
                        setVisitType(e.target.value);
                        setSubmitError('');
                      }}
                    />
                    <Building2 size={18} color="var(--color-primary)" aria-hidden="true" />
                    <span>
                      <strong style={{ display: 'block', fontSize: 'var(--text-sm)' }}>
                        In-person
                      </strong>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                        Standard fee
                      </span>
                    </span>
                  </label>

                  <label
                    htmlFor="visit-video"
                    className={`visit-option ${visitType === 'video' ? 'is-selected' : ''}`.trim()}
                  >
                    <input
                      id="visit-video"
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => {
                        setVisitType(e.target.value);
                        setSubmitError('');
                      }}
                    />
                    <Video size={18} color="var(--color-purple)" aria-hidden="true" />
                    <span>
                      <strong style={{ display: 'block', fontSize: 'var(--text-sm)' }}>
                        Video
                      </strong>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                        80% fee (20% off)
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              <div className="fee-callout" aria-live="polite">
                <div>
                  <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                    Payable fee: ₹{payableFee}
                  </p>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                    {visitType === 'video'
                      ? 'Video consultation rate (80% of base fee, rounded)'
                      : 'Standard in-clinic consultation fee'}
                  </p>
                </div>
                <Badge variant={visitType === 'video' ? 'purple' : 'blue'}>
                  ₹{payableFee}
                </Badge>
              </div>

              <div className="booking-submit-actions">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  loadingText="Confirming Appointment..."
                  disabled={submitting}
                  icon={<CalendarCheck2 size={18} />}
                >
                  Confirm Appointment
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  disabled={submitting}
                  onClick={() => navigate('/my-appointments')}
                >
                  View My Appointments
                </Button>
              </div>
            </form>
          </Card>

          <Card
            title="Booking Review"
            subtitle="Verify details before confirming"
            action={
              <Badge variant={visitType === 'video' ? 'purple' : 'teal'}>
                {visitType === 'video' ? 'Video Consultation' : 'In-person'}
              </Badge>
            }
          >
            {selectedDoctor && (
              <div className="review-doctor-chip">
                <span className="doctor-initials-avatar" aria-hidden="true">
                  {getDoctorInitials(selectedDoctor.name)}
                </span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>
                    {selectedDoctor.name}
                  </p>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                    {selectedDoctor.specialization}
                  </p>
                </div>
              </div>
            )}

            <dl className="summary-rows">
              <div className="summary-row">
                <dt>Doctor</dt>
                <dd>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</dd>
              </div>
              <div className="summary-row">
                <dt>Specialization</dt>
                <dd>{selectedDoctor ? selectedDoctor.specialization : '—'}</dd>
              </div>
              <div className="summary-row">
                <dt>Date</dt>
                <dd>{formatLongDate(date)}</dd>
              </div>
              <div className="summary-row">
                <dt>Time</dt>
                <dd>{timeSlot || '—'}</dd>
              </div>
              <div className="summary-row">
                <dt>Visit Type</dt>
                <dd>
                  {visitType === 'video' ? 'Video Consultation' : 'In-person Consultation'}
                </dd>
              </div>
              <div className="summary-row">
                <dt>Consultation Fee</dt>
                <dd>₹{baseFee}</dd>
              </div>
              {visitType === 'video' && (
                <div className="summary-row">
                  <dt>Video Discount (20%)</dt>
                  <dd style={{ color: 'var(--color-success)' }}>-₹{videoDiscount}</dd>
                </div>
              )}
              <div
                className="summary-row"
                style={{ borderBottom: 'none', paddingBottom: 0, fontSize: 'var(--text-base)' }}
              >
                <dt style={{ fontWeight: 600, color: 'var(--color-text)' }}>Payable Amount</dt>
                <dd style={{ fontSize: 'var(--text-xl)', color: 'var(--color-primary)' }}>
                  ₹{payableFee}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </>
  );
}

export default BookAppointmentPage;

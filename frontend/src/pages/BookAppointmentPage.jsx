import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  IndianRupee,
  Video,
  Building2,
} from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { bookAppointmentApi, fetchDoctors } from '../services/apiClient';
import {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
  calculatePayableFee,
  formatDateDDMMYYYY,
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

  const doctorRef = useRef(null);
  const dateRef = useRef(null);
  const slotRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await fetchDoctors();
        if (!active) return;
        const list = res.doctors || [];
        setDoctors(list);

        const requested = searchParams.get('doctorId');
        const requestedDoc = list.find(
          (d) => d._id === requested && d.isAvailable
        );
        const firstAvailable = list.find((d) => d.isAvailable);
        setDoctorId(requestedDoc?._id || firstAvailable?._id || '');
      } catch (err) {
        if (!active) return;
        setDoctorsError(err.message || 'Unable to load available doctors.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, [searchParams]);

  // Derived during render: never stored in separate state
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? calculatePayableFee(selectedDoctor.consultationFee, visitType)
    : 0;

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
    setSubmitError('');
    setBookedConfirmation(null);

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

    setSubmitting(true);
    try {
      const res = await bookAppointmentApi(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedConfirmation({
        ...res.appointment,
        doctorName: selectedDoctor?.name || 'Doctor',
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setSubmitError(err.message || 'Unable to book this slot. Please try another.');
    } finally {
      setSubmitting(false);
    }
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
          Choose your specialist, preferred date, and clinic time slot. Fee is computed
          on the server; video consultations apply an 80% rate rounded to the nearest rupee.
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

              {bookedConfirmation && (
                <div className="alert-banner success" role="status" aria-live="polite">
                  <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <p>
                      Appointment confirmed! Reference number:{' '}
                      <strong>{bookedConfirmation.appointmentNo}</strong>
                    </p>
                    <p style={{ fontSize: 'var(--text-xs)', marginTop: '4px' }}>
                      {bookedConfirmation.doctorName} on{' '}
                      {formatDateDDMMYYYY(bookedConfirmation.date)} at{' '}
                      {bookedConfirmation.timeSlot} (₹{bookedConfirmation.fee})
                    </p>
                  </div>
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

              <fieldset className="ms-fieldset">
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
                  <IndianRupee size={12} />
                  ₹{payableFee}
                </Badge>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px' }}>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  icon={<CalendarCheck2 size={18} />}
                >
                  Confirm Appointment
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/my-appointments')}
                >
                  View My Appointments
                </Button>
              </div>
            </form>
          </Card>

          <Card
            title="Booking Summary"
            subtitle="Live overview before confirmation"
            action={<Badge variant={visitType === 'video' ? 'purple' : 'teal'}>{visitType}</Badge>}
          >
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
                <dd>{formatDateDDMMYYYY(date)}</dd>
              </div>
              <div className="summary-row">
                <dt>Time</dt>
                <dd>{timeSlot || '—'}</dd>
              </div>
              <div className="summary-row">
                <dt>Visit Type</dt>
                <dd style={{ textTransform: 'capitalize' }}>{visitType}</dd>
              </div>
              <div
                className="summary-row"
                style={{ borderBottom: 'none', paddingBottom: 0, fontSize: 'var(--text-base)' }}
              >
                <dt style={{ fontWeight: 600, color: 'var(--color-text)' }}>Total Payable Fee</dt>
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

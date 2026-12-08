import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Phone,
  Stethoscope,
  UserRound,
  Video,
} from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  advanceAppointmentStatusApi,
  fetchDoctorAppointmentsApi,
  fetchDoctors,
  toggleDoctorAvailabilityApi,
} from '../services/apiClient';
import { formatDateDDMMYYYY, NEXT_STATUS_MAP } from '../utils/clinicHelpers';

const STATUS_BADGE_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
};

export function DoctorPanel() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();

  const [queue, setQueue] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctorData() {
      setLoading(true);
      setErrorMessage('');
      try {
        const [apptsRes, docsRes] = await Promise.all([
          fetchDoctorAppointmentsApi(token),
          fetchDoctors(),
        ]);
        if (!active) return;
        setQueue(apptsRes.appointments || []);
        setDoctors(docsRes.doctors || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setErrorMessage(err.message || 'Unable to load doctor console data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctorData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleAdvanceStatus(appointment) {
    const nextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!nextStatus) return;

    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await advanceAppointmentStatusApi(
        appointment._id,
        token,
        nextStatus
      );
      const updated = res.appointment;
      setQueue((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setStatusMessage(
        `Updated ${updated.appointmentNo} to '${updated.status}'.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setErrorMessage(err.message || 'Failed to update appointment status.');
    }
  }

  async function handleToggleAvailability(doctor) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await toggleDoctorAvailabilityApi(
        doctor._id,
        token,
        !doctor.isAvailable
      );
      const updatedDoc = res.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updatedDoc._id ? updatedDoc : d))
      );
      setStatusMessage(
        `${updatedDoc.name} is now ${updatedDoc.isAvailable ? 'available' : 'unavailable'} (cache invalidated).`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setErrorMessage(err.message || 'Failed to update doctor availability.');
    }
  }

  const activeQueue = queue.filter((item) => item.status !== 'cancelled');
  const myDoctorProfile =
    doctors.find((doc) => doc.name === user?.name) || doctors[0] || null;

  return (
    <>
      <section className="hero-banner" aria-labelledby="doctor-panel-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <Badge variant="purple" icon={<Stethoscope size={14} />}>
            Doctor Console
          </Badge>
          <Badge variant="teal">Lazy-Loaded Route Chunk</Badge>
        </div>
        <h1 id="doctor-panel-heading">Doctor Panel — Today&apos;s Consultation Queue</h1>
        <p style={{ color: 'var(--color-text-secondary)', maxWidth: '62ch' }}>
          Move patients forward through the visit workflow (booked → checked-in →
          in-consultation → completed) and manage clinic availability.
        </p>
      </section>

      {errorMessage && (
        <div className="alert-banner error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="alert-banner success" role="status" aria-live="polite">
          <span>{statusMessage}</span>
        </div>
      )}

      <Card
        title="Clinic Appointments Queue"
        subtitle="Patient details and forward-only visit status controls"
      >
        {loading ? (
          <div style={{ padding: '24px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading patient queue..." />
          </div>
        ) : activeQueue.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)' }}>
            No active appointments in the clinic queue.
          </p>
        ) : (
          <div className="doctor-queue-list">
            {activeQueue.map((item) => {
              const nextStatus = NEXT_STATUS_MAP[item.status];
              return (
                <article
                  key={item._id}
                  className="doctor-queue-row"
                  aria-label={`Appointment ${item.appointmentNo}`}
                >
                  <div className="doctor-queue-info">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <span className="appointment-no">{item.appointmentNo}</span>
                      <Badge variant={STATUS_BADGE_MAP[item.status] || 'grey'}>
                        {item.status}
                      </Badge>
                      {item.visitType === 'video' && (
                        <Badge variant="purple" icon={<Video size={12} />}>
                          VIDEO
                        </Badge>
                      )}
                    </div>

                    <h3
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: 'var(--text-base)',
                        marginTop: '6px',
                      }}
                    >
                      <UserRound size={16} color="var(--color-primary)" aria-hidden="true" />
                      <span>{item.patientId?.name || 'Patient'}</span>
                    </h3>

                    <div className="doctor-queue-meta">
                      <span>
                        <Phone size={14} aria-hidden="true" />
                        {item.patientId?.phone || '—'}
                      </span>
                      <span>
                        <Clock size={14} aria-hidden="true" />
                        {formatDateDDMMYYYY(item.date)} · {item.timeSlot}
                      </span>
                      <span>Doctor: {item.doctorId?.name || 'Assigned Doctor'}</span>
                    </div>
                  </div>

                  <div className="doctor-queue-actions">
                    {nextStatus ? (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<ArrowRight size={14} />}
                        onClick={() => handleAdvanceStatus(item)}
                      >
                        Move to {nextStatus}
                      </Button>
                    ) : (
                      <Badge variant="green">Visit Completed</Badge>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      {myDoctorProfile && (
        <Card
          title="My Availability"
          subtitle="Toggle your own consultation availability (invalidates GET /api/v1/doctors cache)"
          action={
            <Badge variant={myDoctorProfile.isAvailable ? 'teal' : 'grey'}>
              {myDoctorProfile.isAvailable ? 'Available' : 'Unavailable'}
            </Badge>
          }
        >
          <div className="availability-row">
            <div>
              <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                {myDoctorProfile.name}
              </p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                {myDoctorProfile.specialization} · ₹{myDoctorProfile.consultationFee}
              </p>
            </div>
            <Button
              variant={myDoctorProfile.isAvailable ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => handleToggleAvailability(myDoctorProfile)}
            >
              {myDoctorProfile.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

export default DoctorPanel;

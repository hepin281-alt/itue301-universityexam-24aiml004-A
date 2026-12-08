import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import DoctorCard from '../components/clinic/DoctorCard';
import AppointmentCard from '../components/clinic/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import {
  cancelAppointmentApi,
  fetchDoctors,
  fetchMyAppointmentsApi,
} from '../services/apiClient';
import { formatDateDDMMYYYY } from '../utils/clinicHelpers';

export function PatientDashboardPage() {
  const navigate = useNavigate();
  const { user, token, role, logout } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const docsPromise = fetchDoctors();
        const apptsPromise =
          role === 'patient'
            ? fetchMyAppointmentsApi(token)
            : Promise.resolve({ appointments: [] });

        const [docsRes, apptsRes] = await Promise.all([docsPromise, apptsPromise]);
        if (!active) return;
        setDoctors(docsRes.doctors || []);
        setAppointments(apptsRes.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.message || 'Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token, role, logout, navigate]);

  async function handleCancelAppointment(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await cancelAppointmentApi(target._id, token);
      const updatedAppt = res.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updatedAppt._id ? updatedAppt : item))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to cancel appointment.');
    }
  }

  function handleBookDoctor(doctorId) {
    navigate(`/book?doctorId=${encodeURIComponent(doctorId)}`);
  }

  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter(
    (appt) => appt.status === 'completed'
  ).length;
  const upcomingAppointments = appointments.filter(
    (appt) => appt.status === 'booked' || appt.status === 'checked-in'
  );
  const nextUpcoming = upcomingAppointments[0] || null;
  const availableDoctorsCount = doctors.filter((doc) => doc.isAvailable).length;

  return (
    <>
      <section className="hero-banner" aria-labelledby="dashboard-welcome">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Badge variant="blue">Patient Portal</Badge>
              <Badge variant="teal">{availableDoctorsCount} Doctors Available Today</Badge>
            </div>
            <h1 id="dashboard-welcome">Welcome back, {user?.name || 'Patient'}</h1>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: '58ch' }}>
              Manage your upcoming clinic visits, review consultation history, and book
              zero-clash in-person or video appointments in seconds.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            icon={<CalendarPlus size={18} />}
            onClick={() => navigate('/book')}
          >
            Quick Book Appointment
          </Button>
        </div>
      </section>

      {error && (
        <div className="alert-banner error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Card>
          <div style={{ padding: '28px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading patient dashboard..." />
          </div>
        </Card>
      ) : (
        <>
          <section className="stats-grid" aria-label="Appointment statistics">
            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Total Appointments</span>
                  <p className="stat-value">{totalAppointments}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                  aria-hidden="true"
                >
                  <ClipboardList size={22} />
                </span>
              </div>
            </Card>

            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Completed Visits</span>
                  <p className="stat-value">{completedAppointments}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}
                  aria-hidden="true"
                >
                  <CheckCircle2 size={22} />
                </span>
              </div>
            </Card>

            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Upcoming Visits</span>
                  <p className="stat-value">{upcomingAppointments.length}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}
                  aria-hidden="true"
                >
                  <CalendarCheck2 size={22} />
                </span>
              </div>
            </Card>
          </section>

          <div className="grid-2">
            <Card
              title="Upcoming Appointment"
              subtitle="Your next scheduled clinic or video visit"
              action={
                <Button variant="secondary" size="sm" onClick={() => navigate('/my-appointments')}>
                  View All
                </Button>
              }
            >
              {nextUpcoming ? (
                <AppointmentCard
                  appointmentNo={nextUpcoming.appointmentNo}
                  doctorName={nextUpcoming.doctorId?.name || 'Assigned Doctor'}
                  date={nextUpcoming.date}
                  timeSlot={nextUpcoming.timeSlot}
                  visitType={nextUpcoming.visitType}
                  status={nextUpcoming.status}
                  fee={nextUpcoming.fee}
                  onCancel={handleCancelAppointment}
                />
              ) : (
                <div
                  style={{
                    padding: '24px',
                    textAlign: 'center',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-bg)',
                    border: '1px dashed var(--color-border-strong)',
                  }}
                >
                  <p style={{ color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
                    You have no upcoming appointments scheduled.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => navigate('/book')}>
                    Book an Appointment
                  </Button>
                </div>
              )}
            </Card>

            <Card
              title="Recent Activity"
              subtitle="Latest updates across your clinic bookings"
              action={<Activity size={18} color="var(--color-primary)" aria-hidden="true" />}
            >
              {appointments.length === 0 ? (
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                  No recent booking activity yet.
                </p>
              ) : (
                <ul className="activity-list">
                  {appointments.slice(0, 4).map((item) => {
                    const dotClass =
                      item.status === 'checked-in'
                        ? 'teal'
                        : item.status === 'completed'
                        ? 'green'
                        : item.status === 'cancelled'
                        ? 'grey'
                        : '';

                    return (
                      <li key={item._id} className="activity-item">
                        <span className={`activity-dot ${dotClass}`.trim()} aria-hidden="true" />
                        <div>
                          <p style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                            {item.appointmentNo} — {item.doctorId?.name || 'Doctor'} ({item.status})
                          </p>
                          <p
                            style={{
                              fontSize: 'var(--text-xs)',
                              color: 'var(--color-text-muted)',
                              marginTop: '2px',
                            }}
                          >
                            {formatDateDDMMYYYY(item.date)} · {item.timeSlot} · ₹{item.fee}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <Card
            title="Available Doctors"
            subtitle="Live doctor list from MediSlot clinic catalog"
          >
            <div className="doctor-grid">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor._id} doctor={doctor} onBook={handleBookDoctor} />
              ))}
            </div>
          </Card>
        </>
      )}
    </>
  );
}

export default PatientDashboardPage;

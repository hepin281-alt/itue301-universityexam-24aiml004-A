import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import DoctorCard from '../components/clinic/DoctorCard';
import AppointmentCard from '../components/clinic/AppointmentCard';
import {
  cancelMockAppointment,
  getMockAppointments,
  getMockDoctors,
  getMockRecentActivity,
} from '../services/mockClinicService';

export function PatientDashboardPage({ patientName = 'Aarav Joshi' }) {
  const navigate = useNavigate();
  const [doctors] = useState(() => getMockDoctors());
  const [appointments, setAppointments] = useState(() => getMockAppointments());
  const [activity, setActivity] = useState(() => getMockRecentActivity());

  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter(
    (appt) => appt.status === 'completed'
  ).length;
  const upcomingAppointments = appointments.filter(
    (appt) => appt.status === 'booked' || appt.status === 'checked-in'
  );
  const nextUpcoming = upcomingAppointments[0] || null;
  const availableDoctorsCount = doctors.filter((doc) => doc.isAvailable).length;

  function handleCancelAppointment(appointmentNo) {
    const updated = cancelMockAppointment(appointmentNo);
    setAppointments(updated);
    setActivity(getMockRecentActivity());
  }

  function handleBookDoctor(doctorId) {
    navigate(`/book?doctorId=${encodeURIComponent(doctorId)}`);
  }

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
            <h1 id="dashboard-welcome">Welcome back, {patientName}</h1>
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
            <Button variant="secondary" size="sm" onClick={() => navigate('/book')}>
              New Slot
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
          <ul className="activity-list">
            {activity.slice(0, 4).map((item) => {
              const dotClass =
                item.type === 'checked-in'
                  ? 'teal'
                  : item.type === 'completed'
                  ? 'green'
                  : item.type === 'cancelled'
                  ? 'grey'
                  : '';

              return (
                <li key={item.id} className="activity-item">
                  <span className={`activity-dot ${dotClass}`.trim()} aria-hidden="true" />
                  <div>
                    <p style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{item.title}</p>
                    <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      {item.timestamp}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card
        title="Available Doctors"
        subtitle="Select a specialist to book an in-person or discounted video consultation"
      >
        <div className="doctor-grid">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor._id} doctor={doctor} onBook={handleBookDoctor} />
          ))}
        </div>
      </Card>
    </>
  );
}

export default PatientDashboardPage;

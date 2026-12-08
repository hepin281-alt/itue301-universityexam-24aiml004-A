import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Phone,
  Stethoscope,
  UserRound,
  Video,
} from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import {
  NEXT_STATUS_MAP,
  advanceMockAppointmentStatus,
  fetchMockDoctorQueue,
  formatDateDDMMYYYY,
  getMockDoctors,
  toggleMockDoctorAvailability,
} from '../services/mockClinicService';

const STATUS_BADGE_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
};

export function DoctorPanel() {
  const [queue, setQueue] = useState([]);
  const [doctors, setDoctors] = useState(() => getMockDoctors());
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function loadQueue() {
      setLoading(true);
      try {
        const list = await fetchMockDoctorQueue();
        if (active) {
          setQueue(list);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadQueue();
    return () => {
      active = false;
    };
  }, []);

  function handleAdvanceStatus(appointmentNo) {
    try {
      const updated = advanceMockAppointmentStatus(appointmentNo);
      setQueue((prev) =>
        prev.map((item) =>
          item.appointmentNo === appointmentNo ? updated : item
        )
      );
      setStatusMessage(
        `Updated ${appointmentNo} to '${updated.status}'.`
      );
    } catch (err) {
      setStatusMessage(err.message);
    }
  }

  function handleToggleAvailability(doctorId) {
    const updatedDoctors = toggleMockDoctorAvailability(doctorId);
    setDoctors(updatedDoctors);
  }

  const todaysQueue = queue.filter((item) => item.status !== 'cancelled');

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

      {statusMessage && (
        <div className="alert-banner success" role="status" aria-live="polite">
          <span>{statusMessage}</span>
        </div>
      )}

      <Card
        title="Today's Appointments"
        subtitle="Patient details and forward-only visit status controls"
      >
        {loading ? (
          <div style={{ padding: '24px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading patient queue..." />
          </div>
        ) : todaysQueue.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)' }}>
            No active appointments in today&apos;s queue.
          </p>
        ) : (
          <div className="doctor-queue-list">
            {todaysQueue.map((item) => {
              const nextStatus = NEXT_STATUS_MAP[item.status];
              return (
                <article
                  key={item._id || item.appointmentNo}
                  className="doctor-queue-row"
                  aria-label={`Patient ${item.patientName || 'Patient'}`}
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
                      <span>{item.patientName || 'Patient'}</span>
                    </h3>

                    <div className="doctor-queue-meta">
                      <span>
                        <Phone size={14} aria-hidden="true" />
                        {item.patientPhone || '—'}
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
                        onClick={() => handleAdvanceStatus(item.appointmentNo)}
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

      <Card
        title="Clinic Availability"
        subtitle="Toggle doctor availability status (invalidates doctors cache when connected to backend)"
      >
        <div className="grid-2">
          {doctors.map((doc) => (
            <div key={doc._id} className="availability-row">
              <div>
                <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{doc.name}</p>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  {doc.specialization} · ₹{doc.consultationFee}
                </p>
              </div>
              <Button
                variant={doc.isAvailable ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => handleToggleAvailability(doc._id)}
              >
                {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

export default DoctorPanel;

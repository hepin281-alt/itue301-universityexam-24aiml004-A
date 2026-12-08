import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CalendarPlus, Filter, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui';
import AppointmentCard from '../components/clinic/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import {
  cancelAppointmentApi,
  fetchMyAppointmentsApi,
} from '../services/apiClient';
import {
  ALLOWED_STATUSES,
  filterAppointments,
} from '../utils/clinicHelpers';

export function MyAppointmentsPage() {
  const navigate = useNavigate();
  const { token, logout } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    setActionError('');
    try {
      const res = await fetchMyAppointmentsApi(token);
      setAppointments(res.appointments || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError('Unable to load your appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function handleCancel(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    setActionError('');
    try {
      const res = await cancelAppointmentApi(target._id, token);
      const updated = res.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to cancel appointment.');
    }
  }

  const filteredAppointments = filterAppointments(
    appointments,
    statusFilter,
    visitTypeFilter
  );

  return (
    <>
      <section className="hero-banner" aria-labelledby="my-appts-heading">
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
              <Badge variant="blue">Patient Records</Badge>
              <Badge variant="teal">{appointments.length} Total</Badge>
            </div>
            <h1 id="my-appts-heading">My Appointments</h1>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: '58ch' }}>
              Filter your scheduled, in-consultation, completed, and cancelled clinic visits
              instantly without extra server round-trips.
            </p>
          </div>

          <Button
            variant="primary"
            icon={<CalendarPlus size={18} />}
            onClick={() => navigate('/book')}
          >
            Book New Slot
          </Button>
        </div>
      </section>

      <Card
        title="Filter Appointments"
        subtitle="Combine status and visit type filters"
        action={<Filter size={18} color="var(--color-primary)" aria-hidden="true" />}
      >
        <div className="grid-2">
          <div className="ms-field">
            <label className="ms-label" htmlFor="filter-status">
              Status
            </label>
            <select
              id="filter-status"
              name="statusFilter"
              className="ms-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              {ALLOWED_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>

          <div className="ms-field">
            <label className="ms-label" htmlFor="filter-visit-type">
              Visit Type
            </label>
            <select
              id="filter-visit-type"
              name="visitTypeFilter"
              className="ms-select"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </div>
        </div>
      </Card>

      {actionError && (
        <div className="alert-banner error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{actionError}</span>
        </div>
      )}

      {loading && (
        <Card>
          <div style={{ padding: '24px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading your appointments..." />
          </div>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <div className="alert-banner error" role="alert">
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <span>{error}</span>
              <div>
                <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={loadAppointments}>
                  Retry
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <Card>
          <div
            style={{
              padding: '32px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <p style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>
              {appointments.length === 0
                ? 'No appointments booked yet.'
                : 'No appointments match the selected filters.'}
            </p>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
              {appointments.length === 0
                ? 'Schedule your first consultation in just a few clicks.'
                : 'Try resetting status or visit type filters to see all visits.'}
            </p>
            {appointments.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('All');
                  setVisitTypeFilter('All');
                }}
              >
                Reset Filters
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => navigate('/book')}>
                Book Appointment
              </Button>
            )}
          </div>
        </Card>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <section className="grid-2" aria-label="Filtered appointments list">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </section>
      )}
    </>
  );
}

export default MyAppointmentsPage;

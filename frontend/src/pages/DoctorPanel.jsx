import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Phone,
  RefreshCw,
  Search,
  Stethoscope,
  UserCheck,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  advanceAppointmentStatusApi,
  fetchDoctorAppointmentsApi,
  fetchDoctors,
  toggleDoctorAvailabilityApi,
} from '../services/apiClient';
import {
  ALLOWED_STATUSES,
  NEXT_STATUS_MAP,
  formatDateDDMMYYYY,
  getAppointmentYmd,
  getLocalTodayYmd,
} from '../utils/clinicHelpers';

const STATUS_BADGE_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'purple',
  completed: 'green',
  cancelled: 'grey',
};

const STATUS_ACTION_LABEL = {
  booked: 'Move to Checked In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Consultation',
};

function DoctorQueueSkeleton() {
  return (
    <div className="doctor-queue-list" aria-busy="true" aria-label="Loading appointments">
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="skeleton-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
            <div className="skeleton-line skeleton-sm" />
            <div className="skeleton-line skeleton-md" />
            <div className="skeleton-line skeleton-lg" />
          </div>
          <div className="skeleton-btn" />
        </div>
      ))}
    </div>
  );
}

export function DoctorPanel() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();

  const [queue, setQueue] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const [activeTab, setActiveTab] = useState('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const todayYmd = useMemo(() => getLocalTodayYmd(), []);
  const formattedHeaderDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const loadDoctorData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [apptsRes, docsRes] = await Promise.all([
        fetchDoctorAppointmentsApi(token),
        fetchDoctors(),
      ]);
      setQueue(apptsRes.appointments || []);
      setDoctors(docsRes.doctors || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setErrorMessage('Unable to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadDoctorData();
  }, [loadDoctorData]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  async function handleAdvanceStatus(appointment) {
    if (updatingId === appointment._id) return;
    const nextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!nextStatus) return;

    setActionError('');
    setToastMessage('');
    setUpdatingId(appointment._id);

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
      setToastMessage(
        `${updated.appointmentNo} updated to ${updated.status}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Failed to update appointment status.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleToggleAvailability(doctor) {
    if (togglingAvailability) return;
    setActionError('');
    setToastMessage('');
    setTogglingAvailability(true);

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
      setToastMessage(
        `Availability set to ${updatedDoc.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Failed to update doctor availability.');
    } finally {
      setTogglingAvailability(false);
    }
  }

  const todayAppointments = useMemo(
    () =>
      queue.filter(
        (item) =>
          getAppointmentYmd(item.date) === todayYmd && item.status !== 'cancelled'
      ),
    [queue, todayYmd]
  );

  const upcomingAppointments = useMemo(
    () =>
      queue
        .filter(
          (item) =>
            getAppointmentYmd(item.date) > todayYmd && item.status !== 'cancelled'
        )
        .sort((a, b) => {
          const da = getAppointmentYmd(a.date);
          const db = getAppointmentYmd(b.date);
          if (da !== db) return da.localeCompare(db);
          return (a.timeSlot || '').localeCompare(b.timeSlot || '');
        }),
    [queue, todayYmd]
  );

  const stats = useMemo(() => {
    return {
      totalToday: todayAppointments.length,
      waiting: todayAppointments.filter(
        (a) => a.status === 'booked' || a.status === 'checked-in'
      ).length,
      inConsultation: todayAppointments.filter(
        (a) => a.status === 'in-consultation'
      ).length,
      completedToday: todayAppointments.filter(
        (a) => a.status === 'completed'
      ).length,
    };
  }, [todayAppointments]);

  const tabBaseList = useMemo(() => {
    if (activeTab === 'today') return todayAppointments;
    if (activeTab === 'upcoming') return upcomingAppointments;
    return queue;
  }, [activeTab, todayAppointments, upcomingAppointments, queue]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      statusFilter !== 'All' ||
      visitTypeFilter !== 'All' ||
      dateFilter
  );

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabBaseList.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (visitTypeFilter !== 'All' && item.visitType !== visitTypeFilter) {
        return false;
      }
      if (dateFilter && getAppointmentYmd(item.date) !== dateFilter) {
        return false;
      }
      if (q) {
        const patientName = (item.patientId?.name || '').toLowerCase();
        const apptNo = (item.appointmentNo || '').toLowerCase();
        if (!patientName.includes(q) && !apptNo.includes(q)) return false;
      }
      return true;
    });
  }, [tabBaseList, searchQuery, statusFilter, visitTypeFilter, dateFilter]);

  function clearFilters() {
    setSearchQuery('');
    setStatusFilter('All');
    setVisitTypeFilter('All');
    setDateFilter('');
  }

  const myDoctorProfile =
    doctors.find((doc) => doc.name === user?.name) || doctors[0] || null;

  return (
    <>
      <section className="hero-banner" aria-labelledby="doctor-panel-heading">
        <div className="doctor-hero-top">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <Badge variant="purple" icon={<Stethoscope size={14} />}>
                Doctor Console
              </Badge>
              <Badge variant="blue">{stats.totalToday} Today</Badge>
            </div>
            <h1 id="doctor-panel-heading">Doctor Panel</h1>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: '58ch' }}>
              Manage your consultation schedule and patient visits.
            </p>
          </div>

          <div className="doctor-hero-meta">
            <p className="doctor-hero-name">{user?.name || 'Doctor'}</p>
            <p className="doctor-hero-date">
              <Calendar size={14} aria-hidden="true" />
              <span>{formattedHeaderDate}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="doctor-stats-grid" aria-label="Today's consultation statistics">
        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Today&apos;s Appointments</span>
              <p className="stat-value">{stats.totalToday}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
              aria-hidden="true"
            >
              <CalendarCheck2 size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Waiting for Consultation</span>
              <p className="stat-value">{stats.waiting}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}
              aria-hidden="true"
            >
              <UserCheck size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">In Consultation</span>
              <p className="stat-value">{stats.inConsultation}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-purple-soft)', color: 'var(--color-purple)' }}
              aria-hidden="true"
            >
              <Stethoscope size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Completed Today</span>
              <p className="stat-value">{stats.completedToday}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}
              aria-hidden="true"
            >
              <CheckCircle2 size={20} />
            </span>
          </div>
        </Card>
      </section>

      {toastMessage && (
        <div className="doctor-toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="toast-dismiss"
            aria-label="Dismiss notification"
            onClick={() => setToastMessage('')}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="alert-banner error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{actionError}</span>
        </div>
      )}

      <Card
        title="Consultation Queue"
        subtitle="Filter by schedule window, patient name, appointment number, status, or visit type"
        action={
          <span className="queue-match-count">
            Showing {filteredQueue.length}{' '}
            {filteredQueue.length === 1 ? 'appointment' : 'appointments'}
          </span>
        }
      >
        <div className="doctor-tabs" role="tablist" aria-label="Appointment schedule views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'today'}
            className={`doctor-tab ${activeTab === 'today' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('today')}
          >
            <span>Today&apos;s Appointments</span>
            <span className="doctor-tab-count">{todayAppointments.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            className={`doctor-tab ${activeTab === 'upcoming' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('upcoming')}
          >
            <span>Upcoming Appointments</span>
            <span className="doctor-tab-count">{upcomingAppointments.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`doctor-tab ${activeTab === 'all' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('all')}
          >
            <span>All Appointments</span>
            <span className="doctor-tab-count">{queue.length}</span>
          </button>
        </div>

        <div className="doctor-filters-bar">
          <div className="doctor-search-wrap">
            <Search size={16} className="doctor-search-icon" aria-hidden="true" />
            <label htmlFor="doctor-queue-search" className="visually-hidden">
              Search appointments
            </label>
            <input
              id="doctor-queue-search"
              type="search"
              className="ms-input doctor-search-input"
              placeholder="Search by patient name or appointment number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="doctor-filter-controls">
            <div>
              <label htmlFor="doctor-status-filter" className="visually-hidden">
                Filter by status
              </label>
              <select
                id="doctor-status-filter"
                className="ms-select doctor-filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">Status: All</option>
                {ALLOWED_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doctor-visit-filter" className="visually-hidden">
                Filter by visit type
              </label>
              <select
                id="doctor-visit-filter"
                className="ms-select doctor-filter-select"
                value={visitTypeFilter}
                onChange={(e) => setVisitTypeFilter(e.target.value)}
              >
                <option value="All">Visit: All</option>
                <option value="in-person">In-person</option>
                <option value="video">Video</option>
              </select>
            </div>

            <div>
              <label htmlFor="doctor-date-filter" className="visually-hidden">
                Filter by date
              </label>
              <input
                id="doctor-date-filter"
                type="date"
                className="ms-input doctor-filter-date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <DoctorQueueSkeleton />
        ) : errorMessage ? (
          <div className="alert-banner error" role="alert">
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span>{errorMessage}</span>
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw size={14} />}
                  onClick={loadDoctorData}
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="doctor-empty-state">
            {hasActiveFilters ? (
              <>
                <p className="doctor-empty-title">No appointments match your search.</p>
                <p className="doctor-empty-sub">
                  Try clearing or adjusting your search term and filter criteria.
                </p>
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear Filters
                </Button>
              </>
            ) : activeTab === 'today' ? (
              <>
                <p className="doctor-empty-title">No appointments scheduled for today.</p>
                <p className="doctor-empty-sub">
                  Your consultation schedule is currently clear.
                </p>
              </>
            ) : activeTab === 'upcoming' ? (
              <>
                <p className="doctor-empty-title">No upcoming appointments.</p>
                <p className="doctor-empty-sub">
                  Future scheduled appointments will appear here automatically.
                </p>
              </>
            ) : (
              <>
                <p className="doctor-empty-title">No appointments assigned yet.</p>
                <p className="doctor-empty-sub">
                  Patient bookings assigned to you will appear here.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="doctor-queue-list">
            {filteredQueue.map((item) => {
              const actionLabel = STATUS_ACTION_LABEL[item.status];
              const isRowUpdating = updatingId === item._id;
              return (
                <article
                  key={item._id}
                  className="doctor-queue-row"
                  aria-label={`Appointment ${item.appointmentNo}`}
                >
                  <div className="doctor-queue-info">
                    <div className="doctor-queue-badges">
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

                    <h3 className="doctor-queue-patient">
                      <UserRound size={16} color="var(--color-primary)" aria-hidden="true" />
                      <span>{item.patientId?.name || 'Patient'}</span>
                    </h3>

                    <div className="doctor-queue-meta">
                      {item.patientId?.phone && (
                        <span>
                          <Phone size={14} aria-hidden="true" />
                          {item.patientId.phone}
                        </span>
                      )}
                      <span>
                        <Calendar size={14} aria-hidden="true" />
                        {formatDateDDMMYYYY(item.date)}
                      </span>
                      <span>
                        <Clock size={14} aria-hidden="true" />
                        {item.timeSlot}
                      </span>
                      <span style={{ textTransform: 'capitalize' }}>
                        {item.visitType}
                      </span>
                    </div>
                  </div>

                  <div className="doctor-queue-actions">
                    {actionLabel ? (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={isRowUpdating}
                        loadingText="Updating..."
                        disabled={Boolean(updatingId)}
                        icon={<ArrowRight size={14} />}
                        onClick={() => handleAdvanceStatus(item)}
                      >
                        {actionLabel}
                      </Button>
                    ) : item.status === 'completed' ? (
                      <Badge variant="green" icon={<CheckCircle2 size={13} />}>
                        Completed
                      </Badge>
                    ) : (
                      <Badge variant="grey">Cancelled</Badge>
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
          subtitle="Toggle your own consultation availability"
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
              loading={togglingAvailability}
              loadingText="Updating..."
              disabled={togglingAvailability}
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

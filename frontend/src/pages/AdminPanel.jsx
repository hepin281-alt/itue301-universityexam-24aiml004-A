import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  createDoctorApi,
  deleteDoctorApi,
  fetchAdminUsersApi,
  fetchDoctorAppointmentsApi,
  fetchDoctors,
  toggleDoctorAvailabilityApi,
} from '../services/apiClient';
import {
  ALLOWED_STATUSES,
  formatDateDDMMYYYY,
  getAppointmentYmd,
  getDoctorInitials,
  getLocalTodayYmd,
} from '../utils/clinicHelpers';

const STATUS_BADGE_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'purple',
  completed: 'green',
  cancelled: 'grey',
};

const ROLE_BADGE_MAP = {
  patient: 'teal',
  doctor: 'blue',
  admin: 'purple',
};

function AdminSkeleton() {
  return (
    <div className="doctor-queue-list" aria-busy="true" aria-label="Loading admin console">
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

export function AdminPanel() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [activeTab, setActiveTab] = useState('appointments');

  // Appointment filters
  const [apptSearch, setApptSearch] = useState('');
  const [apptStatus, setApptStatus] = useState('All');
  const [apptVisitType, setApptVisitType] = useState('All');
  const [apptDoctorId, setApptDoctorId] = useState('All');
  const [apptDate, setApptDate] = useState('');

  // Doctor management
  const [docSearch, setDocSearch] = useState('');
  const [docAvailFilter, setDocAvailFilter] = useState('All');
  const [togglingDocId, setTogglingDocId] = useState(null);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState(null);
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [docName, setDocName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [docFormErrors, setDocFormErrors] = useState({});
  const [creating, setCreating] = useState(false);

  // User directory filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');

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

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [docsRes, apptsRes, usersRes] = await Promise.all([
        fetchDoctors(),
        fetchDoctorAppointmentsApi(token),
        fetchAdminUsersApi(token),
      ]);
      setDoctors(docsRes.doctors || []);
      setAppointments(apptsRes.appointments || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setErrorMessage('Unable to load admin console data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  function validateDoctorForm() {
    const errors = {};
    if (!docName.trim()) {
      errors.name = 'Doctor name is required.';
    }
    if (!specialization.trim()) {
      errors.specialization = 'Specialization is required.';
    }
    const fee = Number(consultationFee);
    if (!Number.isFinite(fee) || fee < 100 || fee > 5000) {
      errors.consultationFee = 'Consultation fee must be between ₹100 and ₹5000.';
    }
    return errors;
  }

  async function handleAddDoctor(e) {
    e.preventDefault();
    if (creating) return;
    setActionError('');
    setToastMessage('');

    const errors = validateDoctorForm();
    setDocFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      const res = await createDoctorApi(
        {
          name: docName.trim(),
          specialization: specialization.trim(),
          consultationFee: Number(consultationFee),
        },
        token
      );
      setDoctors((prev) =>
        [...prev, res.doctor].sort((a, b) => a.name.localeCompare(b.name))
      );
      setDocName('');
      setSpecialization('');
      setConsultationFee('500');
      setDocFormErrors({});
      setToastMessage(`Added ${res.doctor.name} to clinic directory.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to add doctor.');
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleAvailability(doctor) {
    if (togglingDocId) return;
    setActionError('');
    setToastMessage('');
    setTogglingDocId(doctor._id);

    try {
      const res = await toggleDoctorAvailabilityApi(
        doctor._id,
        token,
        !doctor.isAvailable
      );
      setDoctors((prev) =>
        prev.map((d) => (d._id === res.doctor._id ? res.doctor : d))
      );
      setToastMessage(
        `${res.doctor.name} marked ${res.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Failed to update doctor availability.');
    } finally {
      setTogglingDocId(null);
    }
  }

  async function handleDeleteDoctor(doctor) {
    if (deletingDocId) return;
    setActionError('');
    setToastMessage('');
    setDeletingDocId(doctor._id);

    try {
      await deleteDoctorApi(doctor._id, token);
      setDoctors((prev) => prev.filter((d) => d._id !== doctor._id));
      setConfirmDeleteDocId(null);
      setToastMessage(`Deleted ${doctor.name} from clinic directory.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Failed to delete doctor.');
      setConfirmDeleteDocId(null);
    } finally {
      setDeletingDocId(null);
    }
  }

  const stats = useMemo(() => {
    const availableDoctors = doctors.filter((d) => d.isAvailable).length;
    const todayVisits = appointments.filter(
      (a) => getAppointmentYmd(a.date) === todayYmd && a.status !== 'cancelled'
    ).length;
    const completedVisits = appointments.filter(
      (a) => a.status === 'completed'
    ).length;
    return {
      availableDoctors,
      totalDoctors: doctors.length,
      todayVisits,
      totalUsers: users.length,
      completedVisits,
    };
  }, [doctors, appointments, users, todayYmd]);

  const hasApptFilters = Boolean(
    apptSearch.trim() ||
      apptStatus !== 'All' ||
      apptVisitType !== 'All' ||
      apptDoctorId !== 'All' ||
      apptDate
  );

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return appointments.filter((item) => {
      if (apptStatus !== 'All' && item.status !== apptStatus) return false;
      if (apptVisitType !== 'All' && item.visitType !== apptVisitType) return false;
      if (apptDoctorId !== 'All' && item.doctorId?._id !== apptDoctorId) return false;
      if (apptDate && getAppointmentYmd(item.date) !== apptDate) return false;
      if (q) {
        const patient = (item.patientId?.name || '').toLowerCase();
        const doctor = (item.doctorId?.name || '').toLowerCase();
        const apptNo = (item.appointmentNo || '').toLowerCase();
        if (!patient.includes(q) && !doctor.includes(q) && !apptNo.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [appointments, apptSearch, apptStatus, apptVisitType, apptDoctorId, apptDate]);

  const filteredDoctors = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (docAvailFilter === 'Available' && !doc.isAvailable) return false;
      if (docAvailFilter === 'Unavailable' && doc.isAvailable) return false;
      if (q) {
        const nameMatch = (doc.name || '').toLowerCase().includes(q);
        const specMatch = (doc.specialization || '').toLowerCase().includes(q);
        if (!nameMatch && !specMatch) return false;
      }
      return true;
    });
  }, [doctors, docSearch, docAvailFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'All' && u.role !== userRoleFilter) return false;
      if (q) {
        const nameMatch = (u.name || '').toLowerCase().includes(q);
        const emailMatch = (u.email || '').toLowerCase().includes(q);
        if (!nameMatch && !emailMatch) return false;
      }
      return true;
    });
  }, [users, userSearch, userRoleFilter]);

  function clearApptFilters() {
    setApptSearch('');
    setApptStatus('All');
    setApptVisitType('All');
    setApptDoctorId('All');
    setApptDate('');
  }

  return (
    <>
      <section className="hero-banner" aria-labelledby="admin-panel-heading">
        <div className="doctor-hero-top">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <Badge variant="purple" icon={<ShieldCheck size={14} />}>
                Admin Console
              </Badge>
              <Badge variant="teal">
                {stats.availableDoctors} / {stats.totalDoctors} Doctors Active
              </Badge>
            </div>
            <h1 id="admin-panel-heading">Admin Panel</h1>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: '58ch' }}>
              Oversee clinic specialists, appointments, and user accounts.
            </p>
          </div>

          <div className="doctor-hero-meta">
            <p className="doctor-hero-name">{user?.name || 'Clinic Admin'}</p>
            <p className="doctor-hero-date">
              <Calendar size={14} aria-hidden="true" />
              <span>{formattedHeaderDate}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="doctor-stats-grid" aria-label="Clinic operations statistics">
        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Active Doctors</span>
              <p className="stat-value">
                {stats.availableDoctors}/{stats.totalDoctors}
              </p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
              aria-hidden="true"
            >
              <Stethoscope size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Today&apos;s Clinic Visits</span>
              <p className="stat-value">{stats.todayVisits}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}
              aria-hidden="true"
            >
              <CalendarCheck2 size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Registered Users</span>
              <p className="stat-value">{stats.totalUsers}</p>
            </div>
            <span
              className="stat-icon-box"
              style={{ background: 'var(--color-purple-soft)', color: 'var(--color-purple)' }}
              aria-hidden="true"
            >
              <Users size={20} />
            </span>
          </div>
        </Card>

        <Card>
          <div className="stat-card">
            <div>
              <span className="stat-label">Completed Visits</span>
              <p className="stat-value">{stats.completedVisits}</p>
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
        title="Clinic Administration"
        subtitle="Switch between appointments, specialist doctors, and user accounts"
      >
        <div className="doctor-tabs" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'appointments'}
            className={`doctor-tab ${activeTab === 'appointments' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('appointments')}
          >
            <span>Appointments</span>
            <span className="doctor-tab-count">{appointments.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'doctors'}
            className={`doctor-tab ${activeTab === 'doctors' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('doctors')}
          >
            <span>Doctors Directory</span>
            <span className="doctor-tab-count">{doctors.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`doctor-tab ${activeTab === 'users' ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveTab('users')}
          >
            <span>Users</span>
            <span className="doctor-tab-count">{users.length}</span>
          </button>
        </div>

        {loading ? (
          <AdminSkeleton />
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
                  onClick={loadAdminData}
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : activeTab === 'appointments' ? (
          <>
            <div className="doctor-filters-bar">
              <div className="doctor-search-wrap">
                <Search size={16} className="doctor-search-icon" aria-hidden="true" />
                <label htmlFor="admin-appt-search" className="visually-hidden">
                  Search appointments
                </label>
                <input
                  id="admin-appt-search"
                  type="search"
                  className="ms-input doctor-search-input"
                  placeholder="Search by patient, doctor, or appointment number..."
                  value={apptSearch}
                  onChange={(e) => setApptSearch(e.target.value)}
                />
              </div>

              <div className="doctor-filter-controls">
                <select
                  aria-label="Filter by doctor"
                  className="ms-select doctor-filter-select"
                  value={apptDoctorId}
                  onChange={(e) => setApptDoctorId(e.target.value)}
                >
                  <option value="All">Doctor: All</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  className="ms-select doctor-filter-select"
                  value={apptStatus}
                  onChange={(e) => setApptStatus(e.target.value)}
                >
                  <option value="All">Status: All</option>
                  {ALLOWED_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by visit type"
                  className="ms-select doctor-filter-select"
                  value={apptVisitType}
                  onChange={(e) => setApptVisitType(e.target.value)}
                >
                  <option value="All">Visit: All</option>
                  <option value="in-person">In-person</option>
                  <option value="video">Video</option>
                </select>

                <input
                  aria-label="Filter by date"
                  type="date"
                  className="ms-input doctor-filter-date"
                  value={apptDate}
                  onChange={(e) => setApptDate(e.target.value)}
                />

                {hasApptFilters && (
                  <Button variant="ghost" size="sm" onClick={clearApptFilters}>
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            <p className="queue-match-count" style={{ marginBottom: '12px' }}>
              Showing {filteredAppointments.length}{' '}
              {filteredAppointments.length === 1 ? 'appointment' : 'appointments'}
            </p>

            {filteredAppointments.length === 0 ? (
              <div className="doctor-empty-state">
                <p className="doctor-empty-title">
                  {hasApptFilters
                    ? 'No appointments match your filters.'
                    : 'No appointments recorded yet.'}
                </p>
                {hasApptFilters && (
                  <Button variant="secondary" size="sm" onClick={clearApptFilters}>
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="doctor-queue-list">
                {filteredAppointments.map((item) => (
                  <article key={item._id} className="doctor-queue-row">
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
                        <span>
                          {item.patientId?.name || 'Patient'} →{' '}
                          {item.doctorId?.name || 'Doctor'}
                        </span>
                      </h3>

                      <div className="doctor-queue-meta">
                        <span>{formatDateDDMMYYYY(item.date)} · {item.timeSlot}</span>
                        <span style={{ textTransform: 'capitalize' }}>{item.visitType}</span>
                        <span>Fee: ₹{item.fee}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : activeTab === 'doctors' ? (
          <div className="grid-2">
            <Card
              title="Add Specialist Doctor"
              subtitle="Creates a doctor profile and invalidates GET /doctors cache"
            >
              <form
                onSubmit={handleAddDoctor}
                noValidate
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <Input
                  label="Doctor Name"
                  name="doctorName"
                  placeholder="Dr. Meera Nair"
                  value={docName}
                  error={docFormErrors.name}
                  onChange={(e) => {
                    setDocName(e.target.value);
                    setDocFormErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  required
                />
                <Input
                  label="Specialization"
                  name="specialization"
                  placeholder="Pediatrics"
                  value={specialization}
                  error={docFormErrors.specialization}
                  onChange={(e) => {
                    setSpecialization(e.target.value);
                    setDocFormErrors((prev) => ({ ...prev, specialization: '' }));
                  }}
                  required
                />
                <Input
                  label="Consultation Fee (₹100 – ₹5000)"
                  name="consultationFee"
                  type="number"
                  min={100}
                  max={5000}
                  value={consultationFee}
                  error={docFormErrors.consultationFee}
                  onChange={(e) => {
                    setConsultationFee(e.target.value);
                    setDocFormErrors((prev) => ({ ...prev, consultationFee: '' }));
                  }}
                  required
                />
                <Button
                  type="submit"
                  variant="primary"
                  loading={creating}
                  loadingText="Adding Doctor..."
                  disabled={creating}
                  icon={<Plus size={16} />}
                >
                  Add Doctor
                </Button>
              </form>
            </Card>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="doctor-filter-controls">
                <div className="doctor-search-wrap">
                  <Search size={16} className="doctor-search-icon" aria-hidden="true" />
                  <input
                    aria-label="Search doctors"
                    type="search"
                    className="ms-input doctor-search-input"
                    placeholder="Search doctor or specialty..."
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Filter by availability"
                  className="ms-select doctor-filter-select"
                  value={docAvailFilter}
                  onChange={(e) => setDocAvailFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
              </div>

              <div className="doctor-queue-list">
                {filteredDoctors.map((doc) => (
                  <div key={doc._id} className="availability-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className="doctor-initials-avatar" aria-hidden="true">
                        {getDoctorInitials(doc.name)}
                      </span>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{doc.name}</p>
                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                          {doc.specialization} · ₹{doc.consultationFee}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Badge variant={doc.isAvailable ? 'teal' : 'grey'}>
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </Badge>
                      <Button
                        variant={doc.isAvailable ? 'secondary' : 'primary'}
                        size="sm"
                        loading={togglingDocId === doc._id}
                        loadingText="Saving..."
                        disabled={Boolean(togglingDocId || deletingDocId)}
                        onClick={() => handleToggleAvailability(doc)}
                      >
                        {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                      </Button>
                      {confirmDeleteDocId === doc._id ? (
                        <>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={deletingDocId === doc._id}
                            loadingText="Deleting..."
                            disabled={Boolean(deletingDocId)}
                            onClick={() => handleDeleteDoctor(doc)}
                          >
                            Confirm Delete
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={Boolean(deletingDocId)}
                            onClick={() => setConfirmDeleteDocId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="danger"
                          size="sm"
                          icon={<Trash2 size={14} />}
                          disabled={Boolean(togglingDocId || deletingDocId)}
                          onClick={() => setConfirmDeleteDocId(doc._id)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="doctor-filters-bar">
              <div className="doctor-search-wrap">
                <Search size={16} className="doctor-search-icon" aria-hidden="true" />
                <input
                  aria-label="Search users"
                  type="search"
                  className="ms-input doctor-search-input"
                  placeholder="Search users by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              <div className="doctor-filter-controls">
                <select
                  aria-label="Filter by user role"
                  className="ms-select doctor-filter-select"
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="All">Role: All</option>
                  <option value="patient">patient</option>
                  <option value="doctor">doctor</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </div>

            <p className="queue-match-count" style={{ marginBottom: '12px' }}>
              Showing {filteredUsers.length} {filteredUsers.length === 1 ? 'user' : 'users'}
            </p>

            <div className="grid-2">
              {filteredUsers.map((u) => (
                <div key={u._id} className="availability-row">
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{u.name}</p>
                    <p
                      style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--color-text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '2px',
                      }}
                    >
                      <Mail size={12} aria-hidden="true" />
                      <span>{u.email}</span>
                    </p>
                    <p
                      style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--color-text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '2px',
                      }}
                    >
                      <Phone size={12} aria-hidden="true" />
                      <span>{u.phone}</span>
                    </p>
                  </div>
                  <Badge variant={ROLE_BADGE_MAP[u.role] || 'grey'}>{u.role}</Badge>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </>
  );
}

export default AdminPanel;

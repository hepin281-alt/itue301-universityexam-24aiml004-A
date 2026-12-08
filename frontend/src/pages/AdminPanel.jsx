import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Plus,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Input, LoadingSpinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  createDoctorApi,
  fetchAdminUsersApi,
  fetchDoctorAppointmentsApi,
  fetchDoctors,
  toggleDoctorAvailabilityApi,
} from '../services/apiClient';
import { formatDateDDMMYYYY } from '../utils/clinicHelpers';

export function AdminPanel() {
  const navigate = useNavigate();
  const { token, logout } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [docName, setDocName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAdminData() {
      setLoading(true);
      setErrorMessage('');
      try {
        const [docsRes, apptsRes, usersRes] = await Promise.all([
          fetchDoctors(),
          fetchDoctorAppointmentsApi(token),
          fetchAdminUsersApi(token),
        ]);
        if (!active) return;
        setDoctors(docsRes.doctors || []);
        setAppointments(apptsRes.appointments || []);
        setUsers(usersRes.users || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setErrorMessage(err.message || 'Unable to load admin console data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAdminData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleAddDoctor(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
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
      setDoctors((prev) => [...prev, res.doctor]);
      setDocName('');
      setSpecialization('');
      setConsultationFee('500');
      setStatusMessage(`Added ${res.doctor.name} (doctors cache invalidated).`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setErrorMessage(err.message || 'Unable to add doctor.');
    } finally {
      setCreating(false);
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
      setDoctors((prev) =>
        prev.map((d) => (d._id === res.doctor._id ? res.doctor : d))
      );
      setStatusMessage(
        `${res.doctor.name} marked ${res.doctor.isAvailable ? 'available' : 'unavailable'}.`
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

  return (
    <>
      <section className="hero-banner" aria-labelledby="admin-panel-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <Badge variant="purple" icon={<ShieldCheck size={14} />}>
            Admin Console
          </Badge>
          <Badge variant="teal">Clinic Operations</Badge>
        </div>
        <h1 id="admin-panel-heading">MediSlot Admin Dashboard</h1>
        <p style={{ color: 'var(--color-text-secondary)', maxWidth: '62ch' }}>
          Manage clinic doctors, review registered accounts, and monitor all patient
          appointments across MediSlot.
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
          <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{statusMessage}</span>
        </div>
      )}

      {loading ? (
        <Card>
          <div style={{ padding: '28px 0', display: 'flex', justifyContent: 'center' }}>
            <LoadingSpinner size="lg" label="Loading admin console..." />
          </div>
        </Card>
      ) : (
        <>
          <section className="stats-grid" aria-label="Clinic statistics">
            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Total Doctors</span>
                  <p className="stat-value">{doctors.length}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                  aria-hidden="true"
                >
                  <Stethoscope size={22} />
                </span>
              </div>
            </Card>
            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Registered Users</span>
                  <p className="stat-value">{users.length}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-purple-soft)', color: 'var(--color-purple)' }}
                  aria-hidden="true"
                >
                  <Users size={22} />
                </span>
              </div>
            </Card>
            <Card>
              <div className="stat-card">
                <div>
                  <span className="stat-label">Total Appointments</span>
                  <p className="stat-value">{appointments.length}</p>
                </div>
                <span
                  className="stat-icon-box"
                  style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}
                  aria-hidden="true"
                >
                  <ClipboardList size={22} />
                </span>
              </div>
            </Card>
          </section>

          <div className="grid-2">
            <Card title="Add Specialist Doctor" subtitle="Creates a doctor profile and invalidates cache">
              <form
                onSubmit={handleAddDoctor}
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <Input
                  label="Doctor Name"
                  name="doctorName"
                  placeholder="Dr. Meera Nair"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  required
                />
                <Input
                  label="Specialization"
                  name="specialization"
                  placeholder="Pediatrics"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  required
                />
                <Input
                  label="Consultation Fee (₹100 – ₹5000)"
                  name="consultationFee"
                  type="number"
                  min={100}
                  max={5000}
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" loading={creating} icon={<Plus size={16} />}>
                  Add Doctor
                </Button>
              </form>
            </Card>

            <Card title="Manage Doctors" subtitle="Toggle clinic availability">
              <div className="doctor-queue-list">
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
                      onClick={() => handleToggleAvailability(doc)}
                    >
                      {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card title="Recent Clinic Appointments" subtitle="Latest bookings across all doctors and patients">
            {appointments.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>No appointments recorded yet.</p>
            ) : (
              <div className="doctor-queue-list">
                {appointments.slice(0, 8).map((item) => (
                  <div key={item._id} className="availability-row">
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                        {item.appointmentNo} · {item.patientId?.name || 'Patient'} → {item.doctorId?.name || 'Doctor'}
                      </p>
                      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                        {formatDateDDMMYYYY(item.date)} · {item.timeSlot} · {item.visitType} · ₹{item.fee}
                      </p>
                    </div>
                    <Badge variant={item.status === 'booked' ? 'blue' : item.status === 'completed' ? 'green' : 'teal'}>
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}

export default AdminPanel;

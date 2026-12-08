import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
  Video,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerPatient } from '../services/apiClient';

function HealthcareGraphic() {
  return (
    <div className="auth-illustration" aria-hidden="true">
      <svg
        viewBox="0 0 360 176"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="auth-illustration-svg"
      >
        <defs>
          <linearGradient id="cardBlue" x1="0" y1="0" x2="360" y2="176" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.12" />
            <stop offset="55%" stopColor="#0D9488" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id="pulseStroke" x1="24" y1="96" x2="336" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect x="0.5" y="0.5" width="359" height="175" rx="18" fill="url(#cardBlue)" stroke="#CBD5E1" />
        <rect x="20" y="20" width="156" height="44" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
        <circle cx="42" cy="42" r="10" fill="#EFF6FF" />
        <path d="M42 37V47M37 42H47" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="62" y="34" width="92" height="7" rx="3.5" fill="#0F172A" fillOpacity="0.82" />
        <rect x="62" y="47" width="64" height="5" rx="2.5" fill="#64748B" fillOpacity="0.55" />

        <rect x="204" y="20" width="136" height="44" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
        <rect x="218" y="32" width="68" height="20" rx="10" fill="#F0FDFA" />
        <circle cx="230" cy="42" r="4" fill="#0D9488" />
        <rect x="239" y="39.5" width="36" height="5" rx="2.5" fill="#0D9488" />
        <rect x="296" y="37" width="28" height="10" rx="5" fill="#F5F3FF" />

        <path
          d="M24 114H92L112 86L134 138L158 72L180 124L202 102L224 114H336"
          stroke="url(#pulseStroke)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="158" cy="72" r="5" fill="#2563EB" />
        <circle cx="202" cy="102" r="4.5" fill="#0D9488" />

        <rect x="20" y="144" width="102" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.85" />
        <rect x="132" y="144" width="88" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.85" />
        <rect x="230" y="144" width="110" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login, user, token, role } = useAuth();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setErrorMessage('');
    setSuccessMessage('');
  }

  function validateFields() {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (mode === 'register') {
      if (!name.trim()) {
        errors.name = 'Full name is required.';
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        errors.phone = 'Phone number must be exactly 10 digits.';
      }
    }

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await loginUser({ email: email.trim(), password });
        login({ user: res.user, token: res.token });
        if (res.user.role === 'doctor') {
          navigate('/doctor');
        } else if (res.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/my-appointments');
        }
      } else {
        await registerPatient({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });
        setSuccessMessage('Account created! Sign in with your email and password.');
        setMode('login');
        setPassword('');
        setFieldErrors({});
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (token && user) {
    return (
      <section className="hero-banner" aria-labelledby="active-session-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Badge variant="teal">Signed In</Badge>
          <Badge variant="purple">Role: {role}</Badge>
        </div>
        <h1 id="active-session-heading">Welcome, {user.name}</h1>
        <p style={{ color: 'var(--color-text-secondary)', maxWidth: '56ch' }}>
          Your MediSlot session is active. Jump straight to booking a consultation or
          managing appointments.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '8px' }}>
          {role === 'doctor' ? (
            <Button variant="primary" onClick={() => navigate('/doctor')}>
              Open Doctor Panel
            </Button>
          ) : role === 'admin' ? (
            <Button variant="primary" onClick={() => navigate('/admin')}>
              Open Admin Panel
            </Button>
          ) : (
            <>
              <Button variant="primary" onClick={() => navigate('/book')}>
                Book Appointment
              </Button>
              <Button variant="secondary" onClick={() => navigate('/my-appointments')}>
                My Appointments
              </Button>
              <Button variant="ghost" onClick={() => navigate('/dashboard')}>
                Patient Dashboard
              </Button>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="auth-split" aria-label="MediSlot authentication">
      <div className="auth-brand-panel">
        <div className="auth-brand-badges">
          <Badge variant="blue" icon={<HeartPulse size={14} />}>
            Multi-Speciality Care
          </Badge>
          <Badge variant="teal" icon={<ShieldCheck size={14} />}>
            JWT Protected
          </Badge>
        </div>

        <h1 className="auth-brand-title">
          Clinic appointments without the morning rush.
        </h1>
        <p className="auth-brand-copy">
          MediSlot connects patients and specialists in real time—preventing double-booked
          slots, tracking consultation progress, and keeping doctor availability fast.
        </p>

        <HealthcareGraphic />

        <ul className="auth-highlights">
          <li>
            <CalendarCheck2 size={18} color="var(--color-primary)" aria-hidden="true" />
            <span>Zero slot clashes across 8 daily clinic time windows</span>
          </li>
          <li>
            <Video size={18} color="var(--color-purple)" aria-hidden="true" />
            <span>Instant 20% fee discount on video consultations</span>
          </li>
          <li>
            <ShieldCheck size={18} color="var(--color-teal)" aria-hidden="true" />
            <span>Live status tracking from check-in to completion</span>
          </li>
        </ul>
      </div>

      <div className="auth-card-panel">
        <Card className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`.trim()}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`.trim()}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          <div className="auth-card-heading">
            <h2>{mode === 'login' ? 'Sign in to MediSlot' : 'Create your patient account'}</h2>
            <p>
              {mode === 'login'
                ? 'Patients, doctors, and admins sign in here—routing adapts automatically to your role.'
                : 'New registrations create a Patient account. Doctor accounts are seeded in MongoDB.'}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="auth-form"
          >
            {errorMessage && (
              <div className="alert-banner error" role="alert">
                <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="alert-banner success" role="status" aria-live="polite">
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{successMessage}</span>
              </div>
            )}

            {mode === 'register' && (
              <>
                <Input
                  label="Full Name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Priya Sharma"
                  value={name}
                  error={fieldErrors.name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  icon={<User size={18} />}
                  required
                />
                <Input
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="numeric"
                  placeholder="9876543210"
                  hint="10-digit mobile number"
                  value={phone}
                  error={fieldErrors.phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  icon={<Phone size={18} />}
                  required
                />
              </>
            )}

            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              placeholder="name@medislot.com"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              icon={<Mail size={18} />}
              required
            />

            <div className="ms-field">
              <div className="auth-password-header">
                <label className="ms-label" htmlFor="auth-password">
                  Password <span aria-hidden="true" style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <div className="ms-input-wrap">
                <span className="ms-input-icon">
                  <Lock size={18} />
                </span>
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={6}
                  placeholder="Enter password"
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  className="ms-input has-icon"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  required
                />
              </div>
              {fieldErrors.password ? (
                <span id="auth-password-error" className="ms-field-error" role="alert">
                  {fieldErrors.password}
                </span>
              ) : (
                mode === 'register' && (
                  <span className="ms-field-hint">At least 6 characters.</span>
                )
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="auth-submit-btn"
            >
              {mode === 'login' ? 'Sign In' : 'Create Patient Account'}
            </Button>

            {mode === 'login' && (
              <div className="auth-demo-box">
                <span className="auth-demo-label">Quick Demo Fill (Seeded Accounts)</span>
                <div className="auth-demo-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<User size={14} />}
                    onClick={() => {
                      setEmail('patient@medislot.com');
                      setPassword('Patient@123');
                      setFieldErrors({});
                      setErrorMessage('');
                    }}
                  >
                    Patient Demo
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Stethoscope size={14} />}
                    onClick={() => {
                      setEmail('doctor@medislot.com');
                      setPassword('Doctor@123');
                      setFieldErrors({});
                      setErrorMessage('');
                    }}
                  >
                    Doctor Demo
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ShieldCheck size={14} />}
                    onClick={() => {
                      setEmail('admin@medislot.com');
                      setPassword('Admin@123');
                      setFieldErrors({});
                      setErrorMessage('');
                    }}
                  >
                    Admin Demo
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Card>
      </div>
    </section>
  );
}

export default LoginPage;

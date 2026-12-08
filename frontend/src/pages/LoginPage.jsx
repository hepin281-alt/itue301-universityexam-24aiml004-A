import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerPatient } from '../services/apiClient';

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
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await loginUser({ email, password });
        login({ user: res.user, token: res.token });
        if (res.user.role === 'doctor') {
          navigate('/doctor');
        } else {
          navigate('/my-appointments');
        }
      } else {
        await registerPatient({ name, email, password, phone });
        setSuccessMessage('Registration successful! Please sign in with your credentials.');
        setMode('login');
        setPassword('');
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
    <div className="auth-layout">
      <section className="hero-banner" aria-labelledby="auth-hero-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Badge variant="blue" icon={<ShieldCheck size={14} />}>
            MediSlot Clinic Portal
          </Badge>
          <Badge variant="teal">JWT Secured</Badge>
        </div>
        <h1 id="auth-hero-heading">
          {mode === 'login' ? 'Sign in to MediSlot' : 'Create a Patient Account'}
        </h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>
          Book specialist appointments without double-booking clashes, track your visit
          status live, and save 20% on video consultations.
        </p>
      </section>

      <Card
        title={mode === 'login' ? 'Account Sign In' : 'Patient Registration'}
        subtitle={
          mode === 'login'
            ? 'Enter your registered email and password'
            : 'All new registrations are created with the patient role'
        }
        action={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              variant={mode === 'login' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => {
                setMode('login');
                setErrorMessage('');
                setSuccessMessage('');
              }}
            >
              Sign In
            </Button>
            <Button
              variant={mode === 'register' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => {
                setMode('register');
                setErrorMessage('');
                setSuccessMessage('');
              }}
            >
              Register
            </Button>
          </div>
        }
      >
        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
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
                onChange={(e) => setName(e.target.value)}
                icon={<User size={18} />}
                required
              />
              <Input
                label="Phone Number"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                pattern="\d{10}"
                placeholder="9876543210"
                hint="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
            placeholder="patient@medislot.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail size={18} />}
            required
          />

          <div className="ms-field">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
                className="ms-input has-icon"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {mode === 'register' && (
              <span className="ms-field-hint">At least 6 characters.</span>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
          >
            {mode === 'login' ? 'Sign In' : 'Create Patient Account'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default LoginPage;

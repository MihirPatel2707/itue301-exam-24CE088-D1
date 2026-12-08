import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import TiltSurface from '../components/TiltSurface';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint =
        mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, phone };

      const { ok, data } = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (!ok) {
        setError(data.message || 'Authentication failed');
        return;
      }

      login(data.user, data.token);
      if (data.user?.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/my-appointments');
      }
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-stage">
      <div className="hero-showcase">
        <p className="eyebrow">Next-Gen Spatial Clinic Platform</p>
        <h1 className="hero-title">
          Precision scheduling, zero double-booked slots.
        </h1>
        <p className="muted" style={{ maxWidth: '50ch' }}>
          MediSlot unifies real-time doctor availability caching, conflict-safe slot
          reservation, and instant video consultation pricing in one modern workspace.
        </p>

        <div className="hero-cube-scene">
          <div className="holo-card">
            <div className="holo-top">
              <span className="holo-badge">MediSlot Core v1</span>
              <span className="holo-pulse">
                <span className="pulse-dot" />
                Live Queue Sync
              </span>
            </div>
            <div className="holo-metrics">
              <div className="metric-chip">
                <strong>20% OFF</strong>
                <span>Video Visits</span>
              </div>
              <div className="metric-chip">
                <strong>60s TTL</strong>
                <span>Edge Cache</span>
              </div>
              <div className="metric-chip">
                <strong>Async</strong>
                <span>SMS Events</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <TiltSurface className="panel auth-panel" intensity={6}>
        <div className="auth-header z-lift-sm">
          <p className="eyebrow">Portal Access</p>
          <h2>{mode === 'login' ? 'Sign in to MediSlot' : 'Patient Registration'}</h2>
          <p className="muted">
            {mode === 'login'
              ? 'Manage your consultations, live queue status, and bookings.'
              : 'Create a patient account to book in-person or video consultations.'}
          </p>
        </div>

        <div className="tab-row z-lift-sm">
          <button
            type="button"
            className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register Patient
          </button>
        </div>

        {error && <div className="alert error z-lift-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack z-lift-sm">
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Full Name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Shah"
                />
              </label>

              <label className="field">
                <span>Phone (10 digits)</span>
                <input
                  type="tel"
                  required
                  pattern="\d{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.in"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait…'
              : mode === 'login'
                ? 'Enter Workspace'
                : 'Create Account'}
          </button>
        </form>
      </TiltSurface>
    </section>
  );
}

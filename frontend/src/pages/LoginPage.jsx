import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getHomeRouteForRole } from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, phone };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Authentication failed');
        return;
      }

      login(data.user, data.token);
      navigate(getHomeRouteForRole(data.user.role));
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setMode('login');
    setError('');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <section className="auth-split">
      <div className="auth-showcase">
        <div>
          <span className="showcase-pill">CHARUSAT · MEDISLOT CLINIC PLATFORM</span>
          <h1>
            Zero double-bookings. <span>Instant</span> care tracking.
          </h1>
          <p>
            A fast multi-speciality appointment system for patients and doctors—replacing paper
            registers with real-time slot locking, transparent fee calculation, and live visit
            status updates.
          </p>
        </div>

        <ul className="feature-list">
          <li>
            <span className="feature-dot" />
            <div>
              <strong>Conflict-Free Slot Locking</strong> — Prevents two patients from booking the
              same specialist at the same time slot.
            </div>
          </li>
          <li>
            <span className="feature-dot" />
            <div>
              <strong>20% Video Consultation Savings</strong> — Transparent fee calculation with
              instant confirmation numbers.
            </div>
          </li>
          <li>
            <span className="feature-dot" />
            <div>
              <strong>Live Visit Progression</strong> — Track check-in, consultation, and
              completion in real time.
            </div>
          </li>
        </ul>
      </div>

      <div className="card auth-card">
        <h2 className="auth-card-title">
          {mode === 'login' ? 'Welcome Back' : 'Create Patient Account'}
        </h2>
        <p className="auth-card-sub">
          {mode === 'login'
            ? 'Sign in with your MediSlot account to manage appointments.'
            : 'Register as a patient to book in-person or video consultations.'}
        </p>

        <div className="tab-row" role="tablist">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register Patient
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </label>
              <label className="field">
                <span>Phone (10 digits)</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="\d{10}"
                  required
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              minLength={6}
              required
            />
          </label>

          {error && <p className="alert alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Patient Account'}
          </button>
        </form>

        <div className="demo-box">
          <p className="demo-box-label">Quick Demo Fill</p>
          <div className="demo-actions">
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('patient@medislot.in', 'patient123')}
            >
              Patient (patient@medislot.in)
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('ananya@medislot.in', 'doctor123')}
            >
              Dr. Ananya (ananya@medislot.in)
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('rohan@medislot.in', 'doctor123')}
            >
              Dr. Rohan (rohan@medislot.in)
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('vikram@medislot.in', 'doctor123')}
            >
              Dr. Vikram (vikram@medislot.in)
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('priya@medislot.in', 'doctor123')}
            >
              Dr. Priya (priya@medislot.in)
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('admin@medislot.in', 'admin123')}
            >
              Admin (admin@medislot.in)
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

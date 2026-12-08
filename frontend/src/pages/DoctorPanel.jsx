import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getHomeRouteForRole } from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const NEXT_STATUS_LABEL = {
  booked: 'Check In Patient',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [myDoctor, setMyDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    let active = true;

    const loadDoctorWorkspace = async () => {
      setLoading(true);
      setError('');
      try {
        const [aptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments/doctor`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/doctors/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (aptRes.status === 401 || docRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const aptData = await aptRes.json();
        const docData = await docRes.json();

        if (!aptRes.ok) {
          if (active) setError(aptData.message || 'Unable to load assigned appointments.');
          return;
        }

        if (active) {
          setAppointments(aptData.appointments || []);
          if (docRes.ok) {
            setMyDoctor(docData.doctor || null);
          }
        }
      } catch {
        if (active) setError('Unable to load doctor workspace.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDoctorWorkspace();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  const handleAdvanceStatus = async (id) => {
    setError('');
    setActionMessage('');
    try {
      const res = await fetch(`${API_URL}/appointments/${id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update appointment status.');
        return;
      }
      if (data.appointment) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === data.appointment._id ? data.appointment : a))
        );
        setActionMessage(
          `${data.appointment.appointmentNo} moved to ${data.appointment.status}.`
        );
      }
    } catch {
      setError('Failed to update appointment status.');
    }
  };

  const handleToggleMyAvailability = async () => {
    setError('');
    setActionMessage('');
    try {
      const res = await fetch(`${API_URL}/doctors/me/availability`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update your availability.');
        return;
      }
      if (data.doctor) {
        setMyDoctor(data.doctor);
        setActionMessage(
          `Your availability is now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
        );
      }
    } catch {
      setError('Failed to toggle your availability.');
    }
  };

  const activeQueueCount = appointments.filter(
    (a) => a.status !== 'completed' && a.status !== 'cancelled'
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <section>
      <div className="page-hero">
        <span className="eyebrow">Doctor Workspace · Lazy Chunk</span>
        <h1>Doctor Panel</h1>
        <p>Manage appointments assigned to you and toggle your own availability.</p>
      </div>

      {!loading && (
        <div className="stats-grid">
          <div className="stat-card accent">
            <span className="stat-label">Assigned Appointments</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active Queue</span>
            <span className="stat-value">{activeQueueCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed Visits</span>
            <span className="stat-value">{completedCount}</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="card loading-panel">
          <span className="spinner" />
          <span>Loading doctor tools…</span>
        </div>
      )}
      {error && <p className="alert alert-error">{error}</p>}
      {actionMessage && <p className="alert alert-info">{actionMessage}</p>}

      {!loading && (
        <div className="doctor-grid">
          <div className="card">
            <h2 className="section-title">My Assigned Appointments</h2>
            {appointments.length === 0 ? (
              <p className="loading-text">No appointments assigned to you yet.</p>
            ) : (
              <div className="queue-list">
                {appointments.map((apt) => (
                  <div key={apt._id} className="queue-item">
                    <div>
                      <span className="appointment-no">{apt.appointmentNo}</span>{' '}
                      <strong>{apt.patientId?.name || 'Patient'}</strong>
                      <div className="queue-meta">
                        Date: <strong>{String(apt.date).slice(0, 10)}</strong> · Slot:{' '}
                        <strong>{apt.timeSlot}</strong> · {apt.visitType} · Status:{' '}
                        <strong>{apt.status}</strong>
                      </div>
                    </div>
                    {NEXT_STATUS_LABEL[apt.status] && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAdvanceStatus(apt._id)}
                      >
                        {NEXT_STATUS_LABEL[apt.status]}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="section-title">My Availability</h2>
            {myDoctor ? (
              <div className="queue-item">
                <div>
                  <strong>{myDoctor.name}</strong>
                  <div className="queue-meta">
                    {myDoctor.specialization} · ₹{myDoctor.consultationFee}
                  </div>
                  <div className="queue-meta">
                    <span
                      className={`availability-badge ${myDoctor.isAvailable ? 'on' : 'off'}`}
                    >
                      {myDoctor.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleToggleMyAvailability}
                >
                  {myDoctor.isAvailable ? 'Go Unavailable' : 'Go Available'}
                </button>
              </div>
            ) : (
              <p className="loading-text">No doctor profile linked to this account.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

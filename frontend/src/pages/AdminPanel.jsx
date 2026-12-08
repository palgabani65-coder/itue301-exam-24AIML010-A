import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getHomeRouteForRole } from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function AdminPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create doctor form state
  const [newName, setNewName] = useState('');
  const [newSpec, setNewSpec] = useState('');
  const [newFee, setNewFee] = useState('500');
  const [newAvailable, setNewAvailable] = useState(true);
  const [creating, setCreating] = useState(false);

  // Inline edit doctor state
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSpec, setEditSpec] = useState('');
  const [editFee, setEditFee] = useState('');
  const [editAvailable, setEditAvailable] = useState(true);

  useEffect(() => {
    if (role !== 'admin') return;
    let active = true;

    const loadAdminData = async () => {
      setLoading(true);
      setError('');
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [docRes, userRes, aptRes] = await Promise.all([
          fetch(`${API_URL}/doctors`),
          fetch(`${API_URL}/users`, { headers }),
          fetch(`${API_URL}/appointments`, { headers }),
        ]);

        if (userRes.status === 401 || aptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const [docData, userData, aptData] = await Promise.all([
          docRes.json(),
          userRes.json(),
          aptRes.json(),
        ]);

        if (!userRes.ok || !aptRes.ok) {
          if (active) setError(userData.message || aptData.message || 'Unable to load admin data.');
          return;
        }

        if (active) {
          setDoctors(docData.doctors || []);
          setUsers(userData.users || []);
          setAppointments(aptData.appointments || []);
        }
      } catch {
        if (active) setError('Unable to load clinic administration data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAdminData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'admin') {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/doctors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName,
          specialization: newSpec,
          consultationFee: Number(newFee),
          isAvailable: newAvailable,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to create doctor.');
        return;
      }

      setDoctors((prev) => [...prev, data.doctor]);
      setNewName('');
      setNewSpec('');
      setNewFee('500');
      setNewAvailable(true);
      setFeedback(`Added ${data.doctor.name} (${data.doctor.specialization}).`);
    } catch {
      setError('Network error while creating doctor.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (doc) => {
    setEditingId(doc._id);
    setEditName(doc.name);
    setEditSpec(doc.specialization);
    setEditFee(String(doc.consultationFee));
    setEditAvailable(Boolean(doc.isAvailable));
    setError('');
    setFeedback('');
  };

  const handleSaveEdit = async (id) => {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/doctors/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName,
          specialization: editSpec,
          consultationFee: Number(editFee),
          isAvailable: editAvailable,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update doctor.');
        return;
      }

      setDoctors((prev) => prev.map((d) => (d._id === id ? data.doctor : d)));
      setEditingId(null);
      setFeedback(`Updated ${data.doctor.name} and invalidated doctor cache.`);
    } catch {
      setError('Network error while updating doctor.');
    }
  };

  const handleQuickToggle = async (doc) => {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doc._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !doc.isAvailable }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to toggle availability.');
        return;
      }

      setDoctors((prev) => prev.map((d) => (d._id === doc._id ? data.doctor : d)));
      setFeedback(
        `${data.doctor.name} marked ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch {
      setError('Network error while updating availability.');
    }
  };

  const availableDoctors = doctors.filter((d) => d.isAvailable).length;

  return (
    <section>
      <div className="page-hero">
        <span className="eyebrow">Clinic Administration</span>
        <h1>Admin Panel</h1>
        <p>Manage specialists, fees, availability, clinic users, and overall appointment activity.</p>
      </div>

      {!loading && (
        <div className="stats-grid">
          <div className="stat-card accent">
            <span className="stat-label">Total Doctors</span>
            <span className="stat-value">{doctors.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Available Doctors</span>
            <span className="stat-value">{availableDoctors}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Registered Users</span>
            <span className="stat-value">{users.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Clinic Appointments</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="card loading-panel">
          <span className="spinner" />
          <span>Loading admin workspace...</span>
        </div>
      )}
      {error && <p className="alert alert-error">{error}</p>}
      {feedback && <p className="alert alert-info">{feedback}</p>}

      {!loading && (
        <div className="admin-stack">
          <div className="doctor-grid">
            <div className="card">
              <h2 className="section-title">Manage Doctors</h2>
              <div className="queue-list">
                {doctors.map((doc) => (
                  <div key={doc._id} className="queue-item">
                    {editingId === doc._id ? (
                      <div className="edit-grid">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Doctor name"
                        />
                        <input
                          type="text"
                          value={editSpec}
                          onChange={(e) => setEditSpec(e.target.value)}
                          placeholder="Specialization"
                        />
                        <input
                          type="number"
                          min={100}
                          max={5000}
                          value={editFee}
                          onChange={(e) => setEditFee(e.target.value)}
                          placeholder="Fee (100-5000)"
                        />
                        <label className="checkbox-inline">
                          <input
                            type="checkbox"
                            checked={editAvailable}
                            onChange={(e) => setEditAvailable(e.target.checked)}
                          />
                          <span>Available</span>
                        </label>
                        <div className="edit-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveEdit(doc._id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <strong>{doc.name}</strong>
                          <div className="queue-meta">
                            {doc.specialization} · ₹{doc.consultationFee}
                          </div>
                          <div className="queue-meta">
                            <span
                              className={`availability-badge ${doc.isAvailable ? 'on' : 'off'}`}
                            >
                              {doc.isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                          </div>
                        </div>
                        <div className="edit-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => startEdit(doc)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-dark btn-sm"
                            onClick={() => handleQuickToggle(doc)}
                          >
                            {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 className="section-title">Add New Doctor</h2>
              <form onSubmit={handleCreateDoctor} className="form-stack">
                <label className="field">
                  <span>Doctor Name</span>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Dr. Kavya Desai"
                    required
                  />
                </label>
                <label className="field">
                  <span>Specialization</span>
                  <input
                    type="text"
                    value={newSpec}
                    onChange={(e) => setNewSpec(e.target.value)}
                    placeholder="Neurology"
                    required
                  />
                </label>
                <label className="field">
                  <span>Consultation Fee (₹100 – ₹5000)</span>
                  <input
                    type="number"
                    min={100}
                    max={5000}
                    value={newFee}
                    onChange={(e) => setNewFee(e.target.value)}
                    required
                  />
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={newAvailable}
                    onChange={(e) => setNewAvailable(e.target.checked)}
                  />
                  <span>Available for bookings</span>
                </label>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Doctor'}
                </button>
              </form>
            </div>
          </div>

          <div className="doctor-grid">
            <div className="card">
              <h2 className="section-title">Clinic Appointments (Read-Only)</h2>
              {appointments.length === 0 ? (
                <p className="loading-text">No appointments recorded.</p>
              ) : (
                <div className="queue-list">
                  {appointments.map((apt) => (
                    <div key={apt._id} className="queue-item">
                      <div>
                        <span className="appointment-no">{apt.appointmentNo}</span>{' '}
                        <strong>{apt.patientId?.name || 'Patient'}</strong> with{' '}
                        <strong>{apt.doctorId?.name || 'Doctor'}</strong>
                        <div className="queue-meta">
                          {String(apt.date).slice(0, 10)} · {apt.timeSlot} · {apt.visitType} · ₹
                          {apt.fee} · Status: <strong>{apt.status}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="section-title">Clinic Users</h2>
              <div className="queue-list">
                {users.map((u) => (
                  <div key={u._id} className="queue-item">
                    <div>
                      <strong>{u.name}</strong>{' '}
                      <span className="role-pill-dark">{u.role}</span>
                      <div className="queue-meta">
                        {u.email} · {u.phone}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

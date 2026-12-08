import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let active = true;

    const fetchAppointments = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to load appointments');
        }

        const data = await response.json();
        if (active) {
          setAppointments(data.appointments || []);
        }
      } catch {
        if (active) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionMessage('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const response = await fetch(
        `${API_URL}/appointments/${target._id}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setActionMessage(data.message || 'Failed to cancel appointment.');
        return;
      }

      setAppointments((prev) =>
        prev.map((item) =>
          item._id === data.appointment._id ? data.appointment : item
        )
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch {
      setActionMessage('Unable to cancel appointment. Please try again.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;

  return (
    <section>
      <div className="page-hero">
        <div className="page-hero-row">
          <div>
            <span className="eyebrow">Patient Dashboard</span>
            <h1>My Appointments</h1>
            <p>Track visit progress, filter bookings, or cancel upcoming appointments.</p>
          </div>
          <Link to="/book" className="btn btn-primary btn-sm">
            + Book New Appointment
          </Link>
        </div>
      </div>

      {!loading && !error && (
        <div className="stats-grid">
          <div className="stat-card accent">
            <span className="stat-label">Total Bookings</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Upcoming (Booked)</span>
            <span className="stat-value">{bookedCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Video Visits</span>
            <span className="stat-value">{videoCount}</span>
          </div>
        </div>
      )}

      <div className="filter-bar card">
        <div className="filter-controls">
          <label className="field-inline">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="field-inline">
            <span>Visit Type</span>
            <select
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              {VISIT_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!loading && !error && (
          <span className="result-count">
            Showing {filteredAppointments.length} of {appointments.length}
          </span>
        )}
      </div>

      {actionMessage && <p className="alert alert-info">{actionMessage}</p>}

      {loading && (
        <div className="card loading-panel">
          <span className="spinner" />
          <span>Loading your appointments...</span>
        </div>
      )}

      {!loading && error && <p className="alert alert-error">{error}</p>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="card empty-state">
          <p>No appointments match the selected filters.</p>
          <Link to="/book" className="btn btn-dark btn-sm">
            Book an Appointment
          </Link>
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="cards-grid">
          {filteredAppointments.map((apt) => (
            <AppointmentCard
              key={apt._id || apt.appointmentNo}
              appointmentNo={apt.appointmentNo}
              doctorName={apt.doctorId?.name || 'Doctor'}
              date={apt.date}
              timeSlot={apt.timeSlot}
              visitType={apt.visitType}
              status={apt.status}
              fee={apt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

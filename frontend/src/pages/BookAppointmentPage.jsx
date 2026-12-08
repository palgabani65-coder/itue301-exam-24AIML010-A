import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    let active = true;

    const loadDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.doctors)) {
          setDoctors(data.doctors);
          const firstAvailable = data.doctors.find((d) => d.isAvailable) || data.doctors[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch {
        if (active) setError('Unable to load doctors list. Please try again.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render — never stored in a separate state variable
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : '___';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Could not book appointment');
        return;
      }

      setBookedNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch {
      setError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="page-hero">
        <div className="page-hero-row">
          <div>
            <span className="eyebrow">Patient Scheduling</span>
            <h1>Book Appointment</h1>
            <p>Reserve a specialist slot in seconds. Video consultations receive 20% off.</p>
          </div>
          <Link to="/my-appointments" className="btn btn-ghost-dark btn-sm">
            View My Appointments
          </Link>
        </div>
      </div>

      {loadingDoctors ? (
        <div className="card loading-panel">
          <span className="spinner" />
          <span>Loading available specialists...</span>
        </div>
      ) : (
        <div className="booking-layout">
          <div className="card">
            <form onSubmit={handleSubmit} className="form-stack">
              <label className="field">
                <span>Specialist Doctor</span>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  <option value="">-- Select a Doctor --</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>Appointment Date</span>
                  <input
                    type="date"
                    value={date}
                    min={getTodayISO()}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </label>

                <label className="field">
                  <span>Visit Type</span>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value)}
                    required
                  >
                    <option value="in-person">In-Person Consultation</option>
                    <option value="video">Video Consultation (20% Off)</option>
                  </select>
                </label>
              </div>

              <div className="field">
                <span>Time Slot (Select One)</span>
                <div className="slot-pills">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`slot-pill ${timeSlot === slot ? 'selected' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="alert alert-error">{error}</p>}
              {bookedNo && (
                <div className="alert alert-success">
                  Appointment confirmed! Your appointment number is{' '}
                  <strong>{bookedNo}</strong>.
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !doctorId}
              >
                {submitting ? 'Confirming Slot...' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          <aside className="summary-card">
            <h2>Booking Summary</h2>
            <div className="summary-rows">
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Specialization</span>
                <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{date || '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Time Slot</span>
                <strong>{timeSlot}</strong>
              </div>
              <div className="summary-row">
                <span>Visit Mode</span>
                <strong>{visitType === 'video' ? 'Video (20% Off)' : 'In-Person'}</strong>
              </div>
            </div>

            <div className="fee-banner" aria-live="polite">
              <span>Payable fee: ₹{payableFee}</span>
              <span className="fee-sub">
                {visitType === 'video'
                  ? 'Includes 20% video consultation discount'
                  : 'Standard clinic consultation fee'}
              </span>
            </div>

            {selectedDoctor && !selectedDoctor.isAvailable && (
              <p className="warning-note">
                This specialist is currently marked unavailable and cannot accept new bookings.
              </p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

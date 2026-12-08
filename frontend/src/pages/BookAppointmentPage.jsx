import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import TiltSurface from '../components/TiltSurface';
import { useAuth } from '../context/AuthContext';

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

function getTodayDateInput() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateInput());
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedNo, setConfirmedNo] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setLoadingDoctors(true);
      try {
        const { ok, data } = await apiRequest('/api/v1/doctors');
        if (!active) return;
        if (ok && Array.isArray(data.doctors)) {
          setDoctors(data.doctors);
          const firstAvailable = data.doctors.find((d) => d.isAvailable);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          } else if (data.doctors[0]) {
            setDoctorId(data.doctors[0]._id);
          }
        } else {
          setError(data.message || 'Unable to load doctors list.');
        }
      } catch {
        if (active) setError('Unable to load doctors list.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render from the selected doctor and visit type.
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmedNo('');
    setSubmitting(true);

    try {
      const { status, ok, data } = await apiRequest('/api/v1/appointments', {
        method: 'POST',
        token,
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!ok) {
        setError(data.message || 'Could not book appointment.');
        return;
      }

      setConfirmedNo(data.appointment?.appointmentNo || '');
    } catch {
      setError('Network error while booking appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Patient Booking Console</p>
          <h1>Book an Appointment</h1>
          <p className="muted">
            Select a specialist, date, slot, and visit mode. Video visits automatically apply the 20% discount.
          </p>
        </div>
      </div>

      {loadingDoctors ? (
        <div className="loading-state">Loading available doctors…</div>
      ) : (
        <div className="book-layout">
          <TiltSurface className="panel" intensity={5}>
            <form onSubmit={handleSubmit} className="form-stack z-lift-sm">
              {error && <div className="alert error">{error}</div>}
              {confirmedNo && (
                <div className="alert success">
                  Appointment confirmed! Your Appointment No is{' '}
                  <strong>{confirmedNo}</strong>.
                </div>
              )}

              <label className="field">
                <span>Doctor</span>
                <select
                  required
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                >
                  <option value="" disabled>
                    Select a doctor
                  </option>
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
                  <span>Date</span>
                  <input
                    type="date"
                    required
                    min={getTodayDateInput()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Visit Type</span>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value)}
                  >
                    <option value="in-person">in-person</option>
                    <option value="video">video</option>
                  </select>
                </label>
              </div>

              <div className="field">
                <span>Time Slot</span>
                <div className="slot-pills">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={
                        timeSlot === slot ? 'slot-pill-btn selected' : 'slot-pill-btn'
                      }
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fee-banner">
                <span>
                  Payable fee:{' '}
                  <strong>₹{payableFee !== null ? payableFee : '—'}</strong>
                </span>
                {visitType === 'video' && payableFee !== null && (
                  <span className="fee-note">80% video consultation rate applied</span>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={submitting || !doctorId}
              >
                {submitting ? 'Booking slot…' : 'Confirm Appointment'}
              </button>
            </form>
          </TiltSurface>

          <div className="preview-card-stack">
            <TiltSurface className="panel" intensity={8}>
              <div className="z-lift-sm">
                <p className="eyebrow">Live Pass Preview</p>
                <h2>Consultation Summary</h2>
                <div style={{ marginTop: '1rem' }}>
                  <div className="summary-row">
                    <span>Specialist</span>
                    <strong>{selectedDoctor?.name || '—'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Department</span>
                    <strong>{selectedDoctor?.specialization || '—'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Availability</span>
                    <strong>
                      {selectedDoctor
                        ? selectedDoctor.isAvailable
                          ? 'Available'
                          : 'Unavailable'
                        : '—'}
                    </strong>
                  </div>
                  <div className="summary-row">
                    <span>Schedule</span>
                    <strong>
                      {date} · {timeSlot}
                    </strong>
                  </div>
                  <div className="summary-row">
                    <span>Mode</span>
                    <strong>{visitType}</strong>
                  </div>
                  <div className="summary-row" style={{ borderBottom: 'none' }}>
                    <span>Payable</span>
                    <strong style={{ color: '#2dd4bf', fontSize: '1.15rem' }}>
                      ₹{payableFee !== null ? payableFee : '—'}
                    </strong>
                  </div>
                </div>
              </div>
            </TiltSurface>
          </div>
        </div>
      )}
    </section>
  );
}

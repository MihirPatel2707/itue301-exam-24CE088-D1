import { useEffect, useState } from 'react';
import { apiRequest } from '../api/api';
import TiltSurface from '../components/TiltSurface';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_STEPS = ['booked', 'checked-in', 'in-consultation', 'completed'];

export default function DoctorPanel() {
  const { token, user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctorData() {
      setLoading(true);
      try {
        const [apptRes, docRes] = await Promise.all([
          apiRequest('/api/v1/appointments', { method: 'GET', token }),
          apiRequest('/api/v1/doctors', { method: 'GET' }),
        ]);
        if (!active) return;
        if (apptRes.ok && Array.isArray(apptRes.data.appointments)) {
          setAppointments(apptRes.data.appointments);
        }
        if (docRes.ok && Array.isArray(docRes.data.doctors)) {
          setDoctors(docRes.data.doctors);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctorData();
    return () => {
      active = false;
    };
  }, [token]);

  const handleAdvanceStatus = async (id) => {
    setFeedback('');
    const { ok, data } = await apiRequest(`/api/v1/appointments/${id}/status`, {
      method: 'PATCH',
      token,
    });
    if (!ok) {
      setFeedback(data.message || 'Unable to advance appointment status.');
      return;
    }
    setAppointments((prev) =>
      prev.map((item) => (item._id === data.appointment._id ? data.appointment : item))
    );
    setFeedback(
      `Updated ${data.appointment.appointmentNo} to "${data.appointment.status}".`
    );
  };

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    const { ok, data } = await apiRequest(`/api/v1/doctors/${doctorId}`, {
      method: 'PATCH',
      token,
    });
    if (!ok) {
      setFeedback(data.message || 'Unable to update availability.');
      return;
    }
    setDoctors((prev) =>
      prev.map((doc) => (doc._id === data.doctor._id ? data.doctor : doc))
    );
    setFeedback(
      `${data.doctor.name} availability set to ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
    );
  };

  const activeQueueCount = appointments.filter(
    (a) => a.status !== 'completed' && a.status !== 'cancelled'
  ).length;
  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Clinical Operations (Lazy-Loaded Chunk)</p>
          <h1>Doctor Panel</h1>
          <p className="muted">
            Signed in as {user?.name}. Manage visit progression and doctor availability.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <TiltSurface className="stat-card" intensity={7}>
          <span>Total Appointments</span>
          <strong>{appointments.length}</strong>
        </TiltSurface>
        <TiltSurface className="stat-card" intensity={7}>
          <span>Active Visit Queue</span>
          <strong style={{ color: '#2dd4bf' }}>{activeQueueCount}</strong>
        </TiltSurface>
        <TiltSurface className="stat-card" intensity={7}>
          <span>Available Doctors</span>
          <strong style={{ color: '#38bdf8' }}>
            {availableDoctorsCount} / {doctors.length}
          </strong>
        </TiltSurface>
      </div>

      {feedback && <div className="alert info">{feedback}</div>}

      <TiltSurface className="panel" intensity={3}>
        <div style={{ marginBottom: '1.5rem' }} className="z-lift-sm">
          <h2>Visit Status Updates Workspace</h2>
          <p className="muted" style={{ marginBottom: '1rem' }}>
            Forward-only clinical workflow placeholder and live queue controls:{' '}
            {WORKFLOW_STEPS.join(' → ')}.
          </p>

          {loading ? (
            <div className="loading-state">Loading clinic queue…</div>
          ) : appointments.length === 0 ? (
            <p className="muted">
              No patient visits queued yet. Status progression controls appear here when appointments are booked.
            </p>
          ) : (
            <div className="doctor-table-wrap">
              <table className="doctor-table">
                <thead>
                  <tr>
                    <th>Appt No</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Slot</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => {
                    const canAdvance =
                      appt.status !== 'completed' && appt.status !== 'cancelled';
                    return (
                      <tr key={appt._id}>
                        <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>
                          {appt.appointmentNo}
                        </td>
                        <td>{appt.patientId?.name || 'Patient'}</td>
                        <td>{appt.doctorId?.name || 'Doctor'}</td>
                        <td>{appt.timeSlot}</td>
                        <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                          {appt.status}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={!canAdvance}
                            onClick={() => handleAdvanceStatus(appt._id)}
                          >
                            {canAdvance ? 'Advance Status' : 'Finalized'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </TiltSurface>

      <div className="panel" style={{ marginTop: '1.5rem' }}>
        <h2>Doctor Availability (Cache Invalidation)</h2>
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Toggling availability clears the Redis/node-cache key so the next doctor fetch refreshes from MongoDB.
        </p>
        <div className="doctor-availability-list">
          {doctors.map((doc) => (
            <div key={doc._id} className="availability-row">
              <div>
                <strong>{doc.name}</strong>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  {doc.specialization} · ₹{doc.consultationFee}
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleToggleAvailability(doc._id)}
              >
                {doc.isAvailable ? 'Available (Toggle)' : 'Unavailable (Toggle)'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

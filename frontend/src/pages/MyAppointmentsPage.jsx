import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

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
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const { status, ok, data } = await apiRequest('/api/v1/appointments/my', {
          method: 'GET',
          token,
        });

        if (!active) return;

        if (status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!ok || !Array.isArray(data.appointments)) {
          setError('Unable to load your appointments. Please try again.');
          return;
        }

        setAppointments(data.appointments);
      } catch {
        if (active) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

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
      const { status, ok, data } = await apiRequest(
        `/api/v1/appointments/${target._id}/cancel`,
        {
          method: 'PATCH',
          token,
        }
      );

      if (status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!ok) {
        setActionMessage(data.message || 'Unable to cancel appointment.');
        return;
      }

      if (data.appointment) {
        setAppointments((prev) =>
          prev.map((item) =>
            item._id === data.appointment._id ? data.appointment : item
          )
        );
        setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
      }
    } catch {
      setActionMessage('Network error while cancelling appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Patient Schedule</p>
          <h1>My Appointments</h1>
          <p className="muted">
            View your booked consultations, filter by status or visit type, and cancel upcoming visits.
          </p>
        </div>

        <div className="filters-row">
          <label className="filter-control">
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

          <label className="filter-control">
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
      </div>

      {actionMessage && <div className="alert info">{actionMessage}</div>}

      {loading ? (
        <div className="loading-state">Loading your appointments…</div>
      ) : error ? (
        <div className="alert error">{error}</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="panel empty-state">
          No appointments match the selected filters.
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

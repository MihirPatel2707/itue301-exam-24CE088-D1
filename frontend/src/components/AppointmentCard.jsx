import TiltSurface from './TiltSurface';

const STATUS_COLOR_MAP = {
  booked: {
    background: 'rgba(59, 130, 246, 0.2)',
    color: '#93c5fd',
    borderColor: 'rgba(96, 165, 250, 0.45)',
  },
  'checked-in': {
    background: 'rgba(20, 184, 166, 0.2)',
    color: '#5eead4',
    borderColor: 'rgba(45, 212, 191, 0.45)',
  },
  'in-consultation': {
    background: 'rgba(249, 115, 22, 0.2)',
    color: '#fdba74',
    borderColor: 'rgba(251, 146, 60, 0.45)',
  },
  completed: {
    background: 'rgba(34, 197, 94, 0.2)',
    color: '#86efac',
    borderColor: 'rgba(74, 222, 128, 0.45)',
  },
  cancelled: {
    background: 'rgba(148, 163, 184, 0.16)',
    color: '#cbd5e1',
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <TiltSurface className="appointment-card" intensity={9}>
      <div className="card-header z-lift-sm">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={pillStyle}>
            {status}
          </span>
        </div>
      </div>

      <dl className="card-meta z-lift-sm">
        <div>
          <dt>Date</dt>
          <dd>{formatDateDDMMYYYY(date)}</dd>
        </div>
        <div>
          <dt>Time Slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit Type</dt>
          <dd>{visitType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="card-actions z-lift">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </TiltSurface>
  );
}

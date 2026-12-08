import React from 'react';
import { Calendar, Clock, Video, UserRound, IndianRupee } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { formatDateDDMMYYYY } from '../../services/mockClinicService';

const STATUS_BADGE_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
};

export function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeVariant = STATUS_BADGE_MAP[status] || 'grey';
  const formattedDate = formatDateDDMMYYYY(date);

  return (
    <article className="ms-card appointment-card" aria-label={`Appointment ${appointmentNo}`}>
      <div className="appointment-card-top">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">
            <UserRound size={17} aria-hidden="true" style={{ color: 'var(--color-primary)' }} />
            <span>{doctorName}</span>
          </h3>
        </div>

        <div className="appointment-tags">
          {visitType === 'video' && (
            <Badge variant="purple" icon={<Video size={12} />}>
              VIDEO
            </Badge>
          )}
          <Badge variant={badgeVariant}>{status}</Badge>
        </div>
      </div>

      <dl className="appointment-meta">
        <div className="appointment-meta-item">
          <dt className="visually-hidden">Date</dt>
          <dd>
            <Calendar size={15} aria-hidden="true" />
            <span>{formattedDate}</span>
          </dd>
        </div>

        <div className="appointment-meta-item">
          <dt className="visually-hidden">Time slot</dt>
          <dd>
            <Clock size={15} aria-hidden="true" />
            <span>{timeSlot}</span>
          </dd>
        </div>

        <div className="appointment-meta-item">
          <dt className="visually-hidden">Visit type</dt>
          <dd style={{ textTransform: 'capitalize' }}>
            <span>{visitType}</span>
          </dd>
        </div>

        <div className="appointment-meta-item">
          <dt className="visually-hidden">Fee</dt>
          <dd className="appointment-fee">
            <IndianRupee size={14} aria-hidden="true" />
            <span>₹{fee}</span>
          </dd>
        </div>
      </dl>

      {status === 'booked' && typeof onCancel === 'function' && (
        <div className="appointment-actions">
          <Button
            variant="danger"
            size="sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </Button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;

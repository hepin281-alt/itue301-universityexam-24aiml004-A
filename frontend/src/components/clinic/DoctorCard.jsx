import React from 'react';
import { CalendarPlus, Stethoscope } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export function DoctorCard({ doctor, onBook }) {
  const { _id, name, specialization, consultationFee, isAvailable } = doctor;

  return (
    <article className="ms-card doctor-card" aria-label={name}>
      <div className="doctor-card-head">
        <div className="doctor-avatar" aria-hidden="true">
          <Stethoscope size={20} />
        </div>
        <Badge variant={isAvailable ? 'teal' : 'grey'}>
          {isAvailable ? 'Available' : 'Unavailable'}
        </Badge>
      </div>

      <div className="doctor-card-body">
        <h3 className="doctor-name">{name}</h3>
        <p className="doctor-spec">{specialization}</p>
      </div>

      <div className="doctor-card-foot">
        <div>
          <span className="doctor-fee-label">Consultation Fee</span>
          <p className="doctor-fee-value">₹{consultationFee}</p>
        </div>

        <Button
          variant={isAvailable ? 'primary' : 'secondary'}
          size="sm"
          disabled={!isAvailable}
          icon={<CalendarPlus size={15} />}
          onClick={() => onBook(_id)}
        >
          {isAvailable ? 'Book' : 'Unavailable'}
        </Button>
      </div>
    </article>
  );
}

export default DoctorCard;

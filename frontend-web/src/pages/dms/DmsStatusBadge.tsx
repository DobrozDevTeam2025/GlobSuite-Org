import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

export const DmsStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || 'UNKNOWN').toUpperCase();
  let cls = 'dms-badge dms-badge-neutral';
  let Icon = Clock;

  if (['DELIVERED', 'VERIFIED', 'RECONCILED', 'COMPLETED', 'DISPATCHED', 'VALID', 'AWARDED', 'SETTLED', 'OK', 'ON_TIME'].includes(s)) {
    cls = 'dms-badge dms-badge-success';
    Icon = CheckCircle2;
  } else if (['FAILED_ATTEMPT', 'DISCREPANCY', 'REJECTED', 'CRITICAL', 'EXCURSION', 'ERROR', 'DAMAGE', 'LOSS'].includes(s)) {
    cls = 'dms-badge dms-badge-danger';
    Icon = XCircle;
  } else if (['OPEN', 'PENDING', 'FLAGGED', 'REQUESTED', 'HIGH', 'INVESTIGATING', 'RESCHEDULED', 'RETURN_DUE'].includes(s)) {
    cls = 'dms-badge dms-badge-warning';
    Icon = AlertTriangle;
  } else if (['OUT_FOR_DELIVERY', 'ARRIVED_AT_STOP', 'PLANNED', 'ASSIGNED', 'INBOUND_DOCK', 'SORTATION', 'STAGING_LANE'].includes(s)) {
    cls = 'dms-badge dms-badge-info';
    Icon = Info;
  }

  return (
    <span className={cls} aria-label={`Status ${s.replace(/_/g, ' ')}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{s.replace(/_/g, ' ')}</span>
    </span>
  );
};

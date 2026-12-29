import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

export const FmsStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || 'UNKNOWN').toUpperCase();
  let cls = 'fms-badge fms-badge-neutral';
  let Icon = Clock;

  if (['AVAILABLE', 'COMPLETED', 'RELEASED_TO_SERVICE', 'PASSED', 'MATCHED', 'VALID', 'ACTIVE', 'COACHED', 'IN_SERVICE', 'OK'].includes(s)) {
    cls = 'fms-badge fms-badge-success';
    Icon = CheckCircle2;
  } else if (['GROUNDED', 'FAILED_GROUNDED', 'EXPIRED', 'HIGH', 'CRITICAL', 'EXCURSION', 'SAFETY_CRITICAL_GROUND', 'DECOMMISSIONED', 'DISPUTED', 'STALE'].includes(s)) {
    cls = 'fms-badge fms-badge-danger';
    Icon = XCircle;
  } else if (['MAINTENANCE', 'AWAITING_PARTS', 'EXPIRING_SOON', 'PENDING_REVIEW', 'MEDIUM', 'PASSED_WITH_DEFECTS', 'ANOMALY'].includes(s)) {
    cls = 'fms-badge fms-badge-warning';
    Icon = AlertTriangle;
  } else if (['ASSIGNED', 'ON_TRIP', 'IN_TRANSIT', 'DISPATCHED', 'SCHEDULED', 'IN_PROGRESS', 'GATE_IN', 'DOCK_STAGING'].includes(s)) {
    cls = 'fms-badge fms-badge-info';
    Icon = Info;
  }

  return (
    <span className={cls} aria-label={`Status ${s.replace(/_/g, ' ')}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{s.replace(/_/g, ' ')}</span>
    </span>
  );
};

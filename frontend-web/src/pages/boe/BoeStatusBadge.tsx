import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';

interface Props {
  status: string;
}

export const BoeStatusBadge: React.FC<Props> = ({ status }) => {
  const s = (status || 'UNKNOWN').toUpperCase();

  let cls = 'boe-chip boe-chip-neutral';
  let Icon = Clock;

  if (
    ['APPROVED', 'VERIFIED', 'RELEASED', 'CUSTOMS_RELEASED', 'CARRIER_RELEASED', 'DELIVERED', 'CLOSED', 'CLEAR', 'CLEAN', 'ACKNOWLEDGED', 'ACCEPTED', 'COMPLETED', 'CONFIGURED_SANDBOX', 'HEALTHY'].includes(s)
  ) {
    cls = 'boe-chip boe-chip-success';
    Icon = CheckCircle2;
  } else if (
    ['REJECTED', 'BLOCKED', 'INFECTED', 'OVERDUE', 'HOLD_PLACED', 'MISMATCH', 'FAILED', 'DEAD_LETTER', 'EXPIRED'].includes(s)
  ) {
    cls = 'boe-chip boe-chip-danger';
    Icon = XCircle;
  } else if (
    ['QUERY_RAISED', 'OPEN', 'PENDING_REVIEW', 'VALIDATION_REQUIRED', 'CHANGES_REQUESTED', 'PAYMENT_PENDING', 'PARTIALLY_RELEASED', 'MATCH_REVIEW', 'WARNING', 'REQUESTED', 'PENDING'].includes(s)
  ) {
    cls = 'boe-chip boe-chip-warning';
    Icon = AlertTriangle;
  } else if (
    ['SUBMITTED', 'TRANSMITTED', 'ASSESSED', 'ASSESSED_FINAL', 'ASSESSED_PROVISIONAL', 'BROKER_REVIEW', 'INTERNAL_APPROVAL', 'VALIDATION', 'UNDER_EXAMINATION', 'EXAMINATION'].includes(s)
  ) {
    cls = 'boe-chip boe-chip-info';
    Icon = FileCheck2;
  } else if (s === 'NOT_SUBMITTED') {
    cls = 'boe-chip boe-chip-neutral';
    Icon = ShieldAlert;
  }

  return (
    <span className={cls} aria-label={`Status: ${s.replace(/_/g, ' ')}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{s.replace(/_/g, ' ')}</span>
    </span>
  );
};

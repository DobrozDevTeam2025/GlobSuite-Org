import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

export const FreightStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || 'UNKNOWN').toUpperCase();
  let cls = 'frt-badge frt-badge-neutral';
  let Icon = Clock;

  if (['CLEARED', 'DELIVERED', 'ISSUED', 'PAID', 'SETTLED', 'VERIFIED', 'CLEAN_PRESENTATION', 'GREEN_GATE_RELEASED', 'ASSESSMENT_COMPLETE', 'ZERO_DEFORESTATION_OK', 'APPROVED_FOR_REFUND', 'STUFFED_ON_CONTAINER', 'BUILT_UP', 'FINANCIALLY_CLOSED', 'CONFIRMED', 'ACCEPTED', 'ACTIVE'].includes(s)) {
    cls = 'frt-badge frt-badge-success';
    Icon = CheckCircle2;
  } else if (['CANCELLED', 'REJECTED', 'DNL_HOLD', 'CRITICAL', 'HIGH', 'SURCHARGE_DISPUTED', 'DISPUTE_FILED', 'OVERDUE', 'ON_HOLD'].includes(s)) {
    cls = 'frt-badge frt-badge-danger';
    Icon = XCircle;
  } else if (['EXAMINATION', 'MEDIUM', 'GUARANTEE_ISSUED', 'ACTIVE_TEMP_IMPORT', 'PENDING_INVOICE', 'QUOTED'].includes(s)) {
    cls = 'frt-badge frt-badge-warning';
    Icon = AlertTriangle;
  } else if (['OPEN', 'IN_TRANSIT', 'DEPARTED', 'ARRIVED', 'CARGO_RECEIVED', 'CUSTOMS_EXPORT', 'CUSTOMS_CLEARED', 'LODGED'].includes(s)) {
    cls = 'frt-badge frt-badge-info';
    Icon = Info;
  }

  return (
    <span className={cls} aria-label={`Status ${s.replace(/_/g, ' ')}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{s.replace(/_/g, ' ')}</span>
    </span>
  );
};

interface StatusBadgeProps {
  status: string;
}

const STATUS_MAP: Record<string, string> = {
  approved: 'bg-success',
  completed: 'bg-success',
  passed: 'bg-success',
  paid: 'bg-success',
  delivered: 'bg-success',
  active: 'bg-success',
  running: 'bg-success',
  converted: 'bg-teal text-white',
  in_production: 'bg-primary',
  in_progress: 'bg-primary',
  in_transit: 'bg-info text-dark',
  dispatched: 'bg-info text-dark',
  confirmed: 'bg-primary',
  sent: 'bg-info text-dark',
  quoted: 'bg-info text-dark',
  partial: 'bg-warning text-dark',
  pending: 'bg-warning text-dark',
  planned: 'bg-secondary',
  packing: 'bg-secondary',
  new: 'bg-primary',
  rework: 'bg-warning text-dark',
  qc_hold: 'bg-danger',
  on_hold: 'bg-warning text-dark',
  failed: 'bg-danger',
  rejected: 'bg-danger',
  delayed: 'bg-danger',
  overdue: 'bg-danger',
  unpaid: 'bg-danger',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = (status || 'pending').toLowerCase();
  const cls = STATUS_MAP[normalized] || 'bg-secondary';
  const style = normalized === 'converted' ? { backgroundColor: '#0d9488' } : undefined;
  return (
    <span className={`badge ${cls} text-uppercase`} style={{ ...style, fontSize: '0.7rem', letterSpacing: '0.03em' }}>
      {normalized.replace(/_/g, ' ')}
    </span>
  );
}

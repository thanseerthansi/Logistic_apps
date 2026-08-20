interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = (status || '').toUpperCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  if (['ACTIVE', 'AVAILABLE', 'ONLINE', 'DELIVERED', 'COMPLETED', 'PAID'].includes(normalized)) {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['ON_TRIP', 'IN_PROGRESS', 'ASSIGNED', 'OUT_FOR_DELIVERY'].includes(normalized)) {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (['PENDING', 'PLANNED', 'DRAFT', 'ARRIVED_AT_PICKUP', 'ARRIVED_AT_DESTINATION'].includes(normalized)) {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (['SUSPENDED', 'MAINTENANCE', 'OFFLINE', 'FAILED_DELIVERY', 'FAILED', 'CANCELLED', 'OVERDUE'].includes(normalized)) {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-75" />
      {normalized}
    </span>
  );
}

import { Badge } from '@/components/ui/badge';

const statusStyles = {
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  blocked: 'bg-slate-100 text-slate-800 border-slate-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  draft: 'bg-amber-100 text-amber-800 border-amber-200',
  out_of_stock: 'bg-red-100 text-red-800 border-red-200',
  placed: 'bg-[#0e782c]/10 text-[#0e782c] border-[#0e782c]/20',
  confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  packed: 'bg-violet-100 text-violet-800 border-violet-200',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
  paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const normalized = String(status || 'unknown').toLowerCase();
  const className = statusStyles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <Badge variant="outline" className={className}>
      {normalized.replace(/_/g, ' ')}
    </Badge>
  );
}

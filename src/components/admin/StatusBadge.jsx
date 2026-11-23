import { Badge } from '@/components/ui/badge';

const statusStyles = {
  approved: 'bg-green-100 text-green-800 border-green-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  blocked: 'bg-gray-100 text-gray-800 border-gray-200',
  active: 'bg-green-100 text-green-800 border-green-200',
  inactive: 'bg-gray-100 text-gray-600 border-gray-200',
  published: 'bg-green-100 text-green-800 border-green-200',
  draft: 'bg-amber-100 text-amber-800 border-amber-200',
  out_of_stock: 'bg-red-100 text-red-800 border-red-200',
};

export default function StatusBadge({ status }) {
  const normalized = String(status || 'unknown').toLowerCase();
  const className = statusStyles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <Badge variant="outline" className={className}>
      {normalized}
    </Badge>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export default function PageHeader({ title, description, onRefresh, isRefreshing, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      <div className="flex items-center gap-2">
        {onRefresh && (
          <Button variant="outline" onClick={onRefresh} disabled={isRefreshing}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        )}
        {actions}
      </div>
    </div>
  );
}

export function StatCard({ title, value, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: 'from-[#0e782c] to-[#0c6a27]',
    blue: 'from-sky-500 to-sky-600',
    green: 'from-[#0e782c] to-[#0c6a27]',
    amber: 'from-amber-400 to-amber-500',
    red: 'from-red-500 to-red-600',
    purple: 'from-violet-500 to-violet-600',
  };

  return (
    <Card className="border border-border/80 shadow-sm bg-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {Icon && (
          <div className={`p-2 rounded-lg bg-gradient-to-br ${tones[tone] || tones.brand} shadow-sm`}>
            <Icon className="w-4 h-4 text-white" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="font-display text-3xl font-bold text-foreground">{value ?? '—'}</div>
      </CardContent>
    </Card>
  );
}

export function AlertMessage({ type = 'error', message }) {
  if (!message) return null;

  const styles = {
    error: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900/50 dark:text-red-300',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900/50 dark:text-emerald-300',
    info: 'bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950/40 dark:border-sky-900/50 dark:text-sky-300',
  };

  return (
    <div className={`p-4 rounded-xl border mb-4 text-sm ${styles[type]}`}>
      {message}
    </div>
  );
}

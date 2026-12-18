import { useEffect, useState } from 'react';
import {
  Package,
  Tags,
  ShoppingCart,
  IndianRupee,
  Users,
  Store,
  AlertTriangle,
  Clock3,
  ShoppingBag,
  Heart,
  TicketPercent,
  ArrowRight,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';
import productService from '@/services/product.service';
import categoryService from '@/services/category.service';
import dashboardService from '@/services/dashboard.service';
import PageHeader, { StatCard, AlertMessage } from '@/components/admin/PageHeader';
import { formatInr } from '@/lib/exportReport';
import { Button } from '@/components/ui/button';

const QUICK_LINKS = [
  { to: '/orders', label: 'Orders', hint: 'Fulfilment & payments', icon: ShoppingBag },
  { to: '/customers', label: 'Customers', hint: 'Storefront shoppers', icon: Users },
  { to: '/products', label: 'Products', hint: 'Catalogue & variants', icon: Package },
  { to: '/categories', label: 'Categories', hint: 'Browse structure', icon: Tags },
  { to: '/carts', label: 'Carts', hint: 'Active baskets', icon: ShoppingCart },
  { to: '/wishlists', label: 'Wishlists', hint: 'Saved items', icon: Heart },
  { to: '/coupons', label: 'Coupons', hint: 'Promo codes', icon: TicketPercent },
  { to: '/inventory', label: 'Inventory', hint: 'Stock levels', icon: AlertTriangle },
];

export default function DashboardPage() {
  const [stats, setStats] = useState({
    total_products: 0,
    total_categories: 0,
    total_orders: 0,
    total_revenue: 0,
    daily_revenue: 0,
    monthly_revenue: 0,
    total_customers: 0,
    total_vendors: 0,
    low_stock: 0,
    pending_orders: 0,
    average_order_value: 0,
    sales_trends: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');

      const [products, categories, dashboard] = await Promise.all([
        productService.getAll({ limit: 1 }),
        categoryService.getAll({ limit: 1 }),
        dashboardService.getStats(),
      ]);

      const commerce = dashboard.data || {};

      setStats({
        total_products: products.data?.pagination?.total || 0,
        total_categories: categories.data?.pagination?.total || 0,
        total_orders: commerce.total_orders || 0,
        total_revenue: commerce.total_revenue || 0,
        daily_revenue: commerce.daily_revenue || 0,
        monthly_revenue: commerce.monthly_revenue || 0,
        total_customers: commerce.total_customers || 0,
        total_vendors: commerce.total_vendors || 0,
        low_stock: commerce.low_stock || 0,
        pending_orders: commerce.pending_orders || 0,
        average_order_value: commerce.average_order_value || 0,
        sales_trends: commerce.sales_trends || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const value = (key) => (loading ? '…' : stats[key]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <PageHeader
        title="Ecommerce overview"
        description="Uttar Siri grocery operations — catalogue, customers, orders and revenue"
        onRefresh={fetchStats}
        isRefreshing={loading}
        actions={(
          <Button asChild variant="outline">
            <Link to="/analytics">Open analytics</Link>
          </Button>
        )}
      />

      <AlertMessage message={error} />

      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.14em]">Commerce</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard title="Total Orders" value={value('total_orders')} icon={ShoppingBag} tone="brand" />
          <StatCard
            title="Total Revenue"
            value={loading ? '…' : formatInr(stats.total_revenue)}
            icon={IndianRupee}
            tone="green"
          />
          <StatCard title="Customers" value={value('total_customers')} icon={Users} tone="blue" />
          <StatCard title="Pending Orders" value={value('pending_orders')} icon={Clock3} tone="amber" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Today"
            value={loading ? '…' : formatInr(stats.daily_revenue)}
            icon={IndianRupee}
            tone="green"
          />
          <StatCard
            title="This month"
            value={loading ? '…' : formatInr(stats.monthly_revenue)}
            icon={IndianRupee}
            tone="brand"
          />
          <StatCard
            title="Avg order value"
            value={loading ? '…' : formatInr(stats.average_order_value)}
            icon={ShoppingCart}
            tone="amber"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.14em]">Catalogue</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard title="Products" value={value('total_products')} icon={Package} tone="green" />
          <StatCard title="Categories" value={value('total_categories')} icon={Tags} tone="blue" />
          <StatCard title="Low stock SKUs" value={value('low_stock')} icon={AlertTriangle} tone="amber" />
          <StatCard title="Vendors" value={value('total_vendors')} icon={Store} tone="purple" />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.14em]">Quick links</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="group rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-[#0e782c]/35 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0e782c]/10 text-[#0e782c]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-[#0e782c]" />
                </div>
                <p className="mt-3 font-display font-semibold text-foreground">{link.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{link.hint}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h3 className="mb-4 font-display text-sm font-semibold">Sales trend</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.sales_trends}>
              <defs>
                <linearGradient id="uttarRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0e782c" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#0e782c" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatInr(v)} />
              <Area type="monotone" dataKey="revenue" stroke="#0e782c" fill="url(#uttarRevenue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

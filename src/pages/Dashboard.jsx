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
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Uttar Siri Dashboard"
        description="Live grocery operations overview from catalogue, inventory, orders and analytics"
        onRefresh={fetchStats}
        isRefreshing={loading}
        actions={(
          <Button asChild variant="outline">
            <Link to="/analytics">Open analytics</Link>
          </Button>
        )}
      />

      <AlertMessage message={error} />

      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Catalogue</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Products" value={value('total_products')} icon={Package} tone="green" />
        <StatCard title="Total Categories" value={value('total_categories')} icon={Tags} tone="blue" />
        <StatCard title="Low Stock SKUs" value={value('low_stock')} icon={AlertTriangle} tone="amber" />
        <StatCard title="Total Customers" value={value('total_customers')} icon={Users} tone="purple" />
      </div>

      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Commerce</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Orders" value={value('total_orders')} icon={ShoppingCart} tone="blue" />
        <StatCard
          title="Total Revenue"
          value={loading ? '…' : formatInr(stats.total_revenue)}
          icon={IndianRupee}
          tone="green"
        />
        <StatCard title="Total Vendors" value={value('total_vendors')} icon={Store} tone="purple" />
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
          tone="blue"
        />
        <StatCard
          title="Avg order value"
          value={loading ? '…' : formatInr(stats.average_order_value)}
          icon={ShoppingCart}
          tone="purple"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold">Sales trend (recent)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.sales_trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatInr(v)} />
              <Area type="monotone" dataKey="revenue" stroke="#0e782c" fill="#0e782c33" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

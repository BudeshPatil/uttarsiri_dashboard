import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  FileSpreadsheet,
  IndianRupee,
  ShoppingCart,
  Users,
  Store,
  Package,
  AlertTriangle,
} from 'lucide-react';
import analyticsService from '@/services/analytics.service';
import categoryService from '@/services/category.service';
import vendorService from '@/services/vendor.service';
import PageHeader, { AlertMessage, StatCard } from '@/components/admin/PageHeader';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { downloadCsv, downloadExcel, formatInr } from '@/lib/exportReport';

const SECTIONS = ['sales', 'orders', 'products', 'inventory', 'customers', 'vendors'];

function ChartCard({ title, children }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-foreground">{title}</h3>
      <div className="h-72 w-full">{children}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [section, setSection] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [vendorId, setVendorId] = useState('all');
  const [granularity, setGranularity] = useState('day');
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [overview, setOverview] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const { page, limit, pagination, setPagination, changePage, changeLimit } = usePaginationState(20);

  const filters = useMemo(() => {
    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;
    if (categoryId !== 'all') params.category_id = categoryId;
    if (vendorId !== 'all') params.vendor_id = vendorId;
    if (section === 'sales') params.granularity = granularity;
    params.page = page;
    params.limit = limit;
    return params;
  }, [from, to, categoryId, vendorId, granularity, section, page, limit]);

  useEffect(() => {
    Promise.all([
      categoryService.getAll({ limit: 100 }),
      vendorService.getAll({ limit: 100 }),
    ])
      .then(([catRes, vendorRes]) => {
        setCategories(catRes.data?.categories || catRes.data?.items || []);
        setVendors(vendorRes.data?.vendors || vendorRes.data?.items || []);
      })
      .catch(() => {
        /* filter lists optional */
      });
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const overviewRes = await analyticsService.getOverview(filters);
      setOverview(overviewRes.data);

      let reportRes;
      if (section === 'sales') reportRes = await analyticsService.getSales(filters);
      else if (section === 'orders') reportRes = await analyticsService.getOrders(filters);
      else if (section === 'products') reportRes = await analyticsService.getProducts(filters);
      else if (section === 'inventory') reportRes = await analyticsService.getInventory(filters);
      else if (section === 'customers') reportRes = await analyticsService.getCustomers(filters);
      else reportRes = await analyticsService.getVendors(filters);

      setReport(reportRes.data);
      setPagination(
        reportRes.data?.pagination ||
          reportRes.data?.movements_pagination || {
            page: 1,
            limit,
            total: 0,
            totalPages: 1,
            count: 0,
            hasNext: false,
            hasPrev: false,
          },
      );
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [filters, section, setPagination, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const onExport = async (format) => {
    try {
      setExporting(true);
      setError('');
      const response = await analyticsService.export({
        ...filters,
        section,
        format,
        limit: 100,
        page: 1,
      });
      const { columns = [], rows = [] } = response.data || {};
      const stamp = new Date().toISOString().slice(0, 10);
      const name = `uttarsiri-${section}-${stamp}`;
      if (format === 'xlsx') await downloadExcel(name, columns, rows, section);
      else await downloadCsv(name, columns, rows);
    } catch (err) {
      setError(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const salesTrend = overview?.sales?.trends || report?.trends || [];
  const bestSellers = report?.best_sellers || [];
  const categorySales = report?.category_sales || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Business Analytics"
        description="Live sales, orders, catalogue, inventory, customer and vendor reports from MongoDB aggregations"
        onRefresh={load}
        isRefreshing={loading}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={exporting} onClick={() => onExport('csv')}>
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
            <Button type="button" variant="outline" disabled={exporting} onClick={() => onExport('xlsx')}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Excel
            </Button>
          </div>
        }
      />

      <AlertMessage message={error} />

      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">From</label>
          <Input type="date" value={from} onChange={(e) => { changePage(1); setFrom(e.target.value); }} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">To</label>
          <Input type="date" value={to} onChange={(e) => { changePage(1); setTo(e.target.value); }} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Category</label>
          <Select value={categoryId} onValueChange={(v) => { changePage(1); setCategoryId(v); }}>
            <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.category_id} value={c.category_id}>
                  {c.name_en || c.name || c.category_slug}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Vendor</label>
          <Select value={vendorId} onValueChange={(v) => { changePage(1); setVendorId(v); }}>
            <SelectTrigger><SelectValue placeholder="All vendors" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All vendors</SelectItem>
              {vendors.map((v) => (
                <SelectItem key={v.vendor_id} value={v.vendor_id}>
                  {v.business_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {section === 'sales' ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Trend</label>
            <Select value={granularity} onValueChange={setGranularity}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Daily</SelectItem>
                <SelectItem value="week">Weekly</SelectItem>
                <SelectItem value="month">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="flex items-end">
            <p className="text-xs text-muted-foreground">Filters apply to all report tabs.</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="Total revenue" value={loading ? '…' : formatInr(overview?.sales?.total_revenue)} icon={IndianRupee} tone="green" />
        <StatCard title="Daily revenue" value={loading ? '…' : formatInr(overview?.sales?.daily_revenue)} icon={IndianRupee} tone="blue" />
        <StatCard title="Total orders" value={loading ? '…' : overview?.orders?.total_orders ?? 0} icon={ShoppingCart} tone="blue" />
        <StatCard title="Avg order value" value={loading ? '…' : formatInr(overview?.orders?.average_order_value)} icon={Package} tone="purple" />
        <StatCard title="Customers" value={loading ? '…' : overview?.customers?.total_customers ?? 0} icon={Users} tone="purple" />
        <StatCard title="Low stock SKUs" value={loading ? '…' : overview?.inventory?.low_stock_skus ?? 0} icon={AlertTriangle} tone="amber" />
      </div>

      <Tabs
        value={section}
        onValueChange={(value) => {
          changePage(1);
          setSection(value);
        }}
      >
        <TabsList className="flex h-auto flex-wrap gap-1">
          {SECTIONS.map((id) => (
            <TabsTrigger key={id} value={id} className="capitalize">
              {id}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-4">
            <StatCard title="Weekly revenue" value={formatInr(overview?.sales?.weekly_revenue)} icon={IndianRupee} tone="green" />
            <StatCard title="Monthly revenue" value={formatInr(overview?.sales?.monthly_revenue)} icon={IndianRupee} tone="green" />
            <StatCard title="Pending orders" value={overview?.orders?.pending_orders ?? 0} icon={ShoppingCart} tone="amber" />
            <StatCard title="Vendors" value={overview?.vendors?.total_vendors ?? 0} icon={Store} tone="purple" />
          </div>
          <ChartCard title="Sales trend">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend.map((t) => ({ ...t, label: t.period || t.date }))}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => formatInr(value)} />
                <Area type="monotone" dataKey="revenue" stroke="#0e782c" fill="#0e782c33" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Pending" value={report?.summary?.pending_orders ?? 0} icon={ShoppingCart} tone="amber" />
            <StatCard title="Completed" value={report?.summary?.completed_orders ?? 0} icon={ShoppingCart} tone="green" />
            <StatCard title="Cancelled" value={report?.summary?.cancelled_orders ?? 0} icon={ShoppingCart} tone="red" />
            <StatCard title="AOV" value={formatInr(report?.summary?.average_order_value)} icon={IndianRupee} tone="blue" />
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Placed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.rows || []).map((order) => (
                  <TableRow key={order.order_id}>
                    <TableCell className="font-medium">{order.order_number}</TableCell>
                    <TableCell>{order.customer_name || order.customer_email}</TableCell>
                    <TableCell className="capitalize">{order.order_status}</TableCell>
                    <TableCell className="capitalize">{order.payment_status} · {order.payment_method}</TableCell>
                    <TableCell className="text-right">{formatInr(order.total)}</TableCell>
                    <TableCell>{order.created_at ? String(order.created_at).slice(0, 10) : '—'}</TableCell>
                  </TableRow>
                ))}
                {!loading && !(report?.rows || []).length ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">No orders in this range.</TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={changePage}
            onLimitChange={changeLimit}
            disabled={loading}
          />
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Best sellers (revenue)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bestSellers}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product_name" hide />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatInr(value)} />
                  <Bar dataKey="revenue" fill="#0e782c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Category-wise sales">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categorySales.slice(0, 12)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category_name" hide />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatInr(value)} />
                  <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">Best sellers</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bestSellers.map((row) => (
                    <TableRow key={row.product_id}>
                      <TableCell>{row.product_name}</TableCell>
                      <TableCell>{row.quantity}</TableCell>
                      <TableCell className="text-right">{formatInr(row.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">Low-performing products</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(report?.low_performing || []).map((row) => (
                    <TableRow key={row.product_id}>
                      <TableCell>{row.product_name}</TableCell>
                      <TableCell>{row.quantity}</TableCell>
                      <TableCell className="text-right">{formatInr(row.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold">Variant-wise sales</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Pack</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.variant_sales || []).map((row) => (
                  <TableRow key={row.variant_id}>
                    <TableCell>{row.product_name}</TableCell>
                    <TableCell>{row.sku}</TableCell>
                    <TableCell>{row.unit_label}</TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell className="text-right">{formatInr(row.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={changePage}
            onLimitChange={changeLimit}
            disabled={loading}
          />
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Available units" value={report?.summary?.available_stock ?? 0} icon={Package} tone="green" />
            <StatCard title="Low stock" value={report?.summary?.low_stock ?? 0} icon={AlertTriangle} tone="amber" />
            <StatCard title="Out of stock" value={report?.summary?.out_of_stock ?? 0} icon={AlertTriangle} tone="red" />
            <StatCard title="SKUs tracked" value={report?.summary?.total_skus ?? 0} icon={Package} tone="blue" />
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Variant</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Reserved</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.stock || []).map((row) => (
                  <TableRow key={row.variant_id}>
                    <TableCell className="font-mono text-xs">{row.variant_id}</TableCell>
                    <TableCell>{row.available_stock}</TableCell>
                    <TableCell>{row.reserved_stock}</TableCell>
                    <TableCell className="capitalize">{String(row.status).replaceAll('_', ' ')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold">Stock movement</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Variant</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.movements || []).map((row) => (
                  <TableRow key={row.movement_id}>
                    <TableCell className="capitalize">{row.movement_type}</TableCell>
                    <TableCell className="font-mono text-xs">{row.variant_id}</TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell>{row.previous_available} → {row.new_available}</TableCell>
                    <TableCell>{row.reason || '—'}</TableCell>
                    <TableCell>{row.created_at ? String(row.created_at).slice(0, 19).replace('T', ' ') : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={changePage}
            onLimitChange={changeLimit}
            disabled={loading}
          />
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard title="Total customers" value={report?.summary?.total_customers ?? 0} icon={Users} tone="purple" />
            <StatCard title="New customers" value={report?.summary?.new_customers ?? 0} icon={Users} tone="blue" />
            <StatCard title="Repeat customers" value={report?.summary?.repeat_customers ?? 0} icon={Users} tone="green" />
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead className="text-right">Lifetime value</TableHead>
                  <TableHead>Last order</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.customers || []).map((row) => (
                  <TableRow key={row.customer_id}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>{row.order_count}</TableCell>
                    <TableCell className="text-right">{formatInr(row.lifetime_revenue)}</TableCell>
                    <TableCell>{row.last_order_at ? String(row.last_order_at).slice(0, 10) : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={changePage}
            onLimitChange={changeLimit}
            disabled={loading}
          />
        </TabsContent>

        <TabsContent value="vendors" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Vendor sales" value={formatInr(report?.summary?.total_sales)} icon={IndianRupee} tone="green" />
            <StatCard title="Vendor orders" value={report?.summary?.total_orders ?? 0} icon={ShoppingCart} tone="blue" />
            <StatCard title="Commission" value={formatInr(report?.summary?.total_commission)} icon={IndianRupee} tone="amber" />
            <StatCard title="Settlements (net)" value={formatInr(report?.summary?.total_settlements)} icon={Store} tone="purple" />
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead className="text-right">Sales</TableHead>
                  <TableHead className="text-right">Commission</TableHead>
                  <TableHead className="text-right">Settlement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report?.vendors || []).map((row) => (
                  <TableRow key={row.vendor_id}>
                    <TableCell>{row.business_name}</TableCell>
                    <TableCell className="capitalize">{row.status}</TableCell>
                    <TableCell>{row.orders}</TableCell>
                    <TableCell className="text-right">{formatInr(row.sales)}</TableCell>
                    <TableCell className="text-right">{formatInr(row.commission)} ({Math.round((row.commission_rate || 0) * 100)}%)</TableCell>
                    <TableCell className="text-right">{formatInr(row.settlement_net)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={changePage}
            onLimitChange={changeLimit}
            disabled={loading}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

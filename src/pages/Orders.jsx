import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import orderService from '@/services/order.service';
import PageHeader, { AlertMessage, StatCard } from '@/components/admin/PageHeader';
import StatusBadge from '@/components/admin/StatusBadge';
import Modal from '@/components/admin/Modal';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatInr } from '@/lib/exportReport';
import { ShoppingBag, Clock3, CheckCircle2, XCircle } from 'lucide-react';

const ORDER_STATUSES = ['all', 'placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState(20);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { ...query };
      if (statusFilter !== 'all') params.status = statusFilter;

      const response = await orderService.getAll(params);
      const rows = response.data?.rows || [];
      setOrders(rows);
      setSummary(response.data?.summary || null);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load orders');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, setPagination]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filtered = search
    ? orders.filter((order) => {
        const term = search.toLowerCase();
        return (
          order.order_number?.toLowerCase().includes(term)
          || order.customer_name?.toLowerCase().includes(term)
          || order.customer_email?.toLowerCase().includes(term)
          || order.order_id?.toLowerCase().includes(term)
        );
      })
    : orders;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Orders"
        description="Track storefront orders, payments and fulfilment status"
        onRefresh={fetchOrders}
        isRefreshing={loading}
      />

      <AlertMessage message={error} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Orders" value={loading ? '…' : (summary?.total_orders ?? pagination.total ?? 0)} icon={ShoppingBag} tone="brand" />
        <StatCard title="Pending" value={loading ? '…' : (summary?.pending_orders ?? 0)} icon={Clock3} tone="amber" />
        <StatCard title="Completed" value={loading ? '…' : (summary?.completed_orders ?? 0)} icon={CheckCircle2} tone="green" />
        <StatCard title="Cancelled" value={loading ? '…' : (summary?.cancelled_orders ?? 0)} icon={XCircle} tone="red" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search order #, customer…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); changePage(1); }}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {ORDER_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {status === 'all' ? 'All statuses' : status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Placed</TableHead>
              <TableHead className="text-right">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-10">Loading orders…</TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                  No orders found yet. New storefront checkouts will appear here.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => (
                <TableRow key={order.order_id || order.order_number}>
                  <TableCell className="font-medium">{order.order_number || order.order_id}</TableCell>
                  <TableCell>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{order.customer_name || '—'}</p>
                      <p className="truncate text-xs text-muted-foreground">{order.customer_email || ''}</p>
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge status={order.order_status} /></TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <StatusBadge status={order.payment_status} />
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                        {order.payment_method || '—'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold">{formatInr(order.total)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(order.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setSelected(order)} title="View order">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={changePage}
        onLimitChange={changeLimit}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Order ${selected.order_number || ''}` : 'Order'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-muted-foreground">Customer</p>
                <p className="font-medium">{selected.customer_name || '—'}</p>
                <p className="text-xs text-muted-foreground">{selected.customer_email}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Placed</p>
                <p className="font-medium">{formatDate(selected.created_at)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Order status</p>
                <StatusBadge status={selected.order_status} />
              </div>
              <div>
                <p className="text-muted-foreground">Payment</p>
                <StatusBadge status={selected.payment_status} />
                <p className="text-xs text-muted-foreground mt-1">{selected.payment_method || '—'}</p>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatInr(selected.subtotal)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>{formatInr(selected.discount)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span>{formatInr(selected.tax)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{formatInr(selected.delivery_charges)}</span></div>
              <div className="flex justify-between font-semibold text-base border-t border-border pt-2">
                <span>Total</span>
                <span>{formatInr(selected.total)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Eye, ShoppingCart } from 'lucide-react';
import cartService from '@/services/cart.service';
import PageHeader, { AlertMessage, StatCard } from '@/components/admin/PageHeader';
import Modal from '@/components/admin/Modal';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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

export default function CartsPage() {
  const [carts, setCarts] = useState([]);
  const [stats, setStats] = useState({ total: 0, with_items: 0, empty: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const { pagination, setPagination, changePage, changeLimit, query } = usePaginationState(20);

  const fetchCarts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await cartService.getAll(query);
      const rows = response.data?.carts || [];
      setCarts(rows);
      setStats(response.data?.stats || {
        total: response.data?.pagination?.total || rows.length,
        with_items: rows.filter((c) => (c.item_count || c.items?.length || 0) > 0).length,
        empty: rows.filter((c) => (c.item_count || c.items?.length || 0) === 0).length,
      });
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(
        err.status === 404
          ? 'Cart overview API is not available yet. Restart the Uttar Siri API after the latest admin carts update.'
          : (err.message || 'Failed to load carts'),
      );
      setCarts([]);
    } finally {
      setLoading(false);
    }
  }, [query, setPagination]);

  useEffect(() => {
    fetchCarts();
  }, [fetchCarts]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Carts"
        description="Active storefront carts — abandoned baskets and in-progress checkouts"
        onRefresh={fetchCarts}
        isRefreshing={loading}
      />

      <AlertMessage message={error} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total carts" value={loading ? '…' : stats.total} icon={ShoppingCart} tone="brand" />
        <StatCard title="With items" value={loading ? '…' : stats.with_items} icon={ShoppingCart} tone="green" />
        <StatCard title="Empty" value={loading ? '…' : stats.empty} icon={ShoppingCart} tone="amber" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Coupon</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-10">Loading carts…</TableCell>
              </TableRow>
            ) : carts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-10">
                  No carts recorded yet. Customer carts appear here as shoppers add products.
                </TableCell>
              </TableRow>
            ) : (
              carts.map((cart) => (
                <TableRow key={cart.cart_id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{cart.customer_name || cart.user_id || 'Guest / unknown'}</p>
                      <p className="text-xs text-muted-foreground">{cart.customer_email || ''}</p>
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold">{cart.item_count ?? cart.items?.length ?? 0}</TableCell>
                  <TableCell>{cart.coupon_code || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(cart.updated_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setSelected(cart)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination pagination={pagination} onPageChange={changePage} onLimitChange={changeLimit} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Cart details">
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-muted-foreground">Customer</p>
              <p className="font-medium">{selected.customer_name || selected.user_id}</p>
              <p className="text-xs text-muted-foreground">{selected.customer_email}</p>
            </div>
            <div>
              <p className="text-muted-foreground mb-2">Line items</p>
              {(selected.items || []).length === 0 ? (
                <p className="text-muted-foreground">Cart is empty.</p>
              ) : (
                <ul className="space-y-2 rounded-lg border border-border divide-y divide-border">
                  {selected.items.map((item) => (
                    <li key={`${item.variant_id}-${item.product_id}`} className="flex justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{item.product_name || item.product_id}</p>
                        <p className="text-xs text-muted-foreground truncate">Variant {item.variant_id}</p>
                      </div>
                      <span className="font-semibold">×{item.quantity}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {selected.coupon_code && (
              <p><span className="text-muted-foreground">Coupon:</span> {selected.coupon_code}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

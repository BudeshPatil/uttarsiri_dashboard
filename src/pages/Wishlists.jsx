import { useCallback, useEffect, useState } from 'react';
import { Eye, Heart } from 'lucide-react';
import wishlistService from '@/services/wishlist.service';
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

export default function WishlistsPage() {
  const [wishlists, setWishlists] = useState([]);
  const [stats, setStats] = useState({ total: 0, with_items: 0, total_items: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const { pagination, setPagination, changePage, changeLimit, query } = usePaginationState(20);

  const fetchWishlists = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await wishlistService.getAll(query);
      const rows = response.data?.wishlists || [];
      setWishlists(rows);
      setStats(response.data?.stats || {
        total: response.data?.pagination?.total || rows.length,
        with_items: rows.filter((w) => (w.item_count || w.items?.length || 0) > 0).length,
        total_items: rows.reduce((sum, w) => sum + (w.item_count || w.items?.length || 0), 0),
      });
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(
        err.status === 404
          ? 'Wishlist overview API is not available yet. Restart the Uttar Siri API after the latest admin wishlists update.'
          : (err.message || 'Failed to load wishlists'),
      );
      setWishlists([]);
    } finally {
      setLoading(false);
    }
  }, [query, setPagination]);

  useEffect(() => {
    fetchWishlists();
  }, [fetchWishlists]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Wishlists"
        description="Products customers saved for later on the Uttar Siri storefront"
        onRefresh={fetchWishlists}
        isRefreshing={loading}
      />

      <AlertMessage message={error} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Wishlists" value={loading ? '…' : stats.total} icon={Heart} tone="brand" />
        <StatCard title="With items" value={loading ? '…' : stats.with_items} icon={Heart} tone="green" />
        <StatCard title="Saved items" value={loading ? '…' : stats.total_items} icon={Heart} tone="amber" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-10">Loading wishlists…</TableCell>
              </TableRow>
            ) : wishlists.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-10">
                  No wishlists yet. Saved products from the storefront will show up here.
                </TableCell>
              </TableRow>
            ) : (
              wishlists.map((wishlist) => (
                <TableRow key={wishlist.wishlist_id || wishlist.user_id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{wishlist.customer_name || wishlist.user_id || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{wishlist.customer_email || ''}</p>
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold">{wishlist.item_count ?? wishlist.items?.length ?? 0}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(wishlist.updated_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setSelected(wishlist)}>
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

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Wishlist details">
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-muted-foreground">Customer</p>
              <p className="font-medium">{selected.customer_name || selected.user_id}</p>
              <p className="text-xs text-muted-foreground">{selected.customer_email}</p>
            </div>
            <div>
              <p className="text-muted-foreground mb-2">Saved products</p>
              {(selected.items || []).length === 0 ? (
                <p className="text-muted-foreground">Wishlist is empty.</p>
              ) : (
                <ul className="space-y-2 rounded-lg border border-border divide-y divide-border">
                  {selected.items.map((item) => (
                    <li key={`${item.variant_id || item.product_id}-${item.added_at || ''}`} className="px-3 py-2">
                      <p className="font-medium">{item.product_name || item.product_id}</p>
                      {item.variant_id && (
                        <p className="text-xs text-muted-foreground">Variant {item.variant_id}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

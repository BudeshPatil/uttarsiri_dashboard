import { useCallback, useEffect, useState } from 'react';
import { PackageMinus, History } from 'lucide-react';
import inventoryService from '@/services/inventory.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import StatusBadge from '@/components/admin/StatusBadge';
import Modal from '@/components/admin/Modal';
import FormField from '@/components/admin/FormField';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [view, setView] = useState('all');
  const [adjusting, setAdjusting] = useState(null);
  const [historyItem, setHistoryItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [formData, setFormData] = useState({
    mode: 'adjustment',
    adjustment: 0,
    available_stock: 0,
    low_stock_threshold: 5,
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = view === 'low'
        ? await inventoryService.getLowStock(query)
        : await inventoryService.getAll(query);
      setItems(response.data?.inventory || []);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination, view]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if (!success && !error) return undefined;
    const timer = setTimeout(() => {
      setSuccess('');
      setError('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [success, error]);

  const openAdjust = (item) => {
    setAdjusting(item);
    setFormData({
      mode: 'adjustment',
      adjustment: 0,
      available_stock: item.available_stock ?? 0,
      low_stock_threshold: item.low_stock_threshold ?? 5,
      reason: '',
    });
  };

  const openHistory = async (item) => {
    try {
      setError('');
      const response = await inventoryService.getByVariantId(item.variant_id, { limit: 50 });
      setHistoryItem(response.data);
      setHistory(response.data?.movements || []);
    } catch (err) {
      setError(err.message || 'Failed to load stock history');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjusting) return;
    try {
      setSubmitting(true);
      const payload = {
        reason: formData.reason,
        low_stock_threshold: Number(formData.low_stock_threshold),
      };

      if (formData.mode === 'set') {
        payload.available_stock = Number(formData.available_stock);
      } else {
        payload.adjustment = Number(formData.adjustment);
        payload.movement_type = 'adjustment';
      }

      await inventoryService.update(adjusting.variant_id, payload);
      setSuccess('Inventory updated successfully');
      setAdjusting(null);
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to update inventory');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Inventory"
        description="Variant-wise stock overview, low-stock alerts, adjustments and movement history"
        onRefresh={fetchItems}
        isRefreshing={loading}
        actions={(
          <Select value={view} onValueChange={setView}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stock</SelectItem>
              <SelectItem value="low">Low stock only</SelectItem>
            </SelectContent>
          </Select>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Variant SKU</TableHead>
                <TableHead>Pack size</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Reserved</TableHead>
                <TableHead>Threshold</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">No inventory records</TableCell></TableRow>
              ) : items.map((item) => {
                const variant = item.variant || {};
                const low = item.available_stock <= item.low_stock_threshold;
                return (
                  <TableRow key={item.inventory_id || item.variant_id}>
                    <TableCell className="font-mono text-xs">{variant.sku || item.variant_id}</TableCell>
                    <TableCell>{variant.weight ? `${variant.weight} ${variant.unit}` : '—'}</TableCell>
                    <TableCell className={low ? 'text-red-600 font-semibold' : ''}>{item.available_stock}</TableCell>
                    <TableCell>{item.reserved_stock}</TableCell>
                    <TableCell>{item.low_stock_threshold}</TableCell>
                    <TableCell>
                      <StatusBadge status={item.available_stock <= 0 ? 'out_of_stock' : low ? 'pending' : 'active'} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Adjust stock" onClick={() => openAdjust(item)}>
                          <PackageMinus className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Movement history" onClick={() => openHistory(item)}>
                          <History className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <Pagination
          page={pagination.page || page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit || limit}
          onPageChange={changePage}
          onLimitChange={changeLimit}
          disabled={loading}
        />
      </div>

      <Modal
        open={Boolean(adjusting)}
        title="Adjust stock"
        onClose={() => setAdjusting(null)}
        footer={(
          <>
            <Button variant="outline" onClick={() => setAdjusting(null)}>Cancel</Button>
            <Button onClick={handleAdjust} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </>
        )}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <FormField label="Mode">
            <Select value={formData.mode} onValueChange={(mode) => setFormData((prev) => ({ ...prev, mode }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="adjustment">Relative adjustment (+/-)</SelectItem>
                <SelectItem value="set">Set absolute available stock</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          {formData.mode === 'adjustment' ? (
            <FormField label="Adjustment" hint="Use negative values to reduce stock">
              <Input
                type="number"
                value={formData.adjustment}
                onChange={(e) => setFormData((prev) => ({ ...prev, adjustment: e.target.value }))}
              />
            </FormField>
          ) : (
            <FormField label="Available stock">
              <Input
                type="number"
                value={formData.available_stock}
                onChange={(e) => setFormData((prev) => ({ ...prev, available_stock: e.target.value }))}
              />
            </FormField>
          )}
          <FormField label="Low-stock threshold">
            <Input
              type="number"
              value={formData.low_stock_threshold}
              onChange={(e) => setFormData((prev) => ({ ...prev, low_stock_threshold: e.target.value }))}
            />
          </FormField>
          <FormField label="Reason">
            <Textarea
              rows={3}
              value={formData.reason}
              onChange={(e) => setFormData((prev) => ({ ...prev, reason: e.target.value }))}
            />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={Boolean(historyItem)}
        title="Stock movement history"
        onClose={() => {
          setHistoryItem(null);
          setHistory([]);
        }}
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            Available: <strong>{historyItem?.available_stock}</strong> · Reserved: <strong>{historyItem?.reserved_stock}</strong>
          </p>
          {history.length === 0 ? (
            <p className="text-sm text-gray-500">No movements yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {history.map((movement) => (
                <div key={movement.movement_id} className="rounded-lg border border-gray-100 p-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium capitalize">{movement.movement_type}</span>
                    <span className="text-gray-500">{new Date(movement.created_at).toLocaleString()}</span>
                  </div>
                  <div className="text-gray-600 mt-1">
                    Qty {movement.quantity} · {movement.previous_available} → {movement.new_available}
                  </div>
                  {movement.reason ? <div className="text-gray-500 mt-1">{movement.reason}</div> : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

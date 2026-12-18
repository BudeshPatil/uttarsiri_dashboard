import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, TicketPercent } from 'lucide-react';
import couponService from '@/services/coupon.service';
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
import { formatInr } from '@/lib/exportReport';

const emptyForm = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: 10,
  minimum_order_amount: 0,
  max_discount_amount: '',
  usage_limit: '',
  per_user_limit: 1,
  starts_at: '',
  expires_at: '',
  status: 'active',
};

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const { pagination, setPagination, changePage, changeLimit, query } = usePaginationState(20);

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await couponService.getAll(query);
      setCoupons(response.data?.coupons || []);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  useEffect(() => {
    if (!success && !error) return undefined;
    const timer = setTimeout(() => {
      setSuccess('');
      setError('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [success, error]);

  const openCreate = () => {
    setEditing(null);
    setFormData(emptyForm);
    setShowModal(true);
  };

  const openEdit = (coupon) => {
    setEditing(coupon);
    setFormData({
      code: coupon.code || '',
      description: coupon.description || '',
      discount_type: coupon.discount_type || 'percentage',
      discount_value: coupon.discount_value ?? 10,
      minimum_order_amount: coupon.minimum_order_amount ?? 0,
      max_discount_amount: coupon.max_discount_amount ?? '',
      usage_limit: coupon.usage_limit ?? '',
      per_user_limit: coupon.per_user_limit ?? 1,
      starts_at: coupon.starts_at ? String(coupon.starts_at).slice(0, 10) : '',
      expires_at: coupon.expires_at ? String(coupon.expires_at).slice(0, 10) : '',
      status: coupon.status || 'active',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      const payload = {
        ...formData,
        discount_value: Number(formData.discount_value),
        minimum_order_amount: Number(formData.minimum_order_amount) || 0,
        max_discount_amount: formData.max_discount_amount === '' ? null : Number(formData.max_discount_amount),
        usage_limit: formData.usage_limit === '' ? null : Number(formData.usage_limit),
        per_user_limit: Number(formData.per_user_limit) || 1,
        starts_at: formData.starts_at || null,
        expires_at: formData.expires_at || null,
      };

      if (editing) {
        await couponService.update(editing.coupon_id, payload);
        setSuccess('Coupon updated');
      } else {
        await couponService.create(payload);
        setSuccess('Coupon created');
      }
      setShowModal(false);
      fetchCoupons();
    } catch (err) {
      setError(err.message || 'Failed to save coupon');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await couponService.remove(coupon.coupon_id);
      setSuccess('Coupon deleted');
      fetchCoupons();
    } catch (err) {
      setError(err.message || 'Failed to delete coupon');
    }
  };

  const discountLabel = (coupon) => {
    if (coupon.discount_type === 'fixed') return formatInr(coupon.discount_value);
    return `${coupon.discount_value}%`;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Coupons"
        description="Discount codes for the Uttar Siri grocery storefront"
        onRefresh={fetchCoupons}
        isRefreshing={loading}
        actions={(
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add coupon
          </Button>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Validity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-10">Loading coupons…</TableCell>
              </TableRow>
            ) : coupons.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                  <div className="flex flex-col items-center gap-2">
                    <TicketPercent className="w-8 h-8 text-[#0e782c]" />
                    <p>No coupons yet. Create your first promo code.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              coupons.map((coupon) => (
                <TableRow key={coupon.coupon_id}>
                  <TableCell>
                    <p className="font-semibold tracking-wide">{coupon.code}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{coupon.description || '—'}</p>
                  </TableCell>
                  <TableCell>{discountLabel(coupon)}</TableCell>
                  <TableCell>
                    {coupon.used_count || 0}
                    {coupon.usage_limit != null ? ` / ${coupon.usage_limit}` : ''}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(coupon.starts_at)} → {formatDate(coupon.expires_at)}
                  </TableCell>
                  <TableCell><StatusBadge status={coupon.status} /></TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(coupon)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(coupon)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination pagination={pagination} onPageChange={changePage} onLimitChange={changeLimit} />

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit coupon' : 'Add coupon'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Code" required>
            <Input
              value={formData.code}
              onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              required
              placeholder="FRESH10"
            />
          </FormField>
          <FormField label="Description">
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              rows={2}
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Discount type">
              <Select
                value={formData.discount_type}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, discount_type: value }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="fixed">Fixed amount</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Discount value" required>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.discount_value}
                onChange={(e) => setFormData((prev) => ({ ...prev, discount_value: e.target.value }))}
                required
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Min order amount">
              <Input
                type="number"
                min="0"
                value={formData.minimum_order_amount}
                onChange={(e) => setFormData((prev) => ({ ...prev, minimum_order_amount: e.target.value }))}
              />
            </FormField>
            <FormField label="Max discount">
              <Input
                type="number"
                min="0"
                value={formData.max_discount_amount}
                onChange={(e) => setFormData((prev) => ({ ...prev, max_discount_amount: e.target.value }))}
                placeholder="Optional"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Usage limit">
              <Input
                type="number"
                min="1"
                value={formData.usage_limit}
                onChange={(e) => setFormData((prev) => ({ ...prev, usage_limit: e.target.value }))}
                placeholder="Unlimited"
              />
            </FormField>
            <FormField label="Per user limit">
              <Input
                type="number"
                min="1"
                value={formData.per_user_limit}
                onChange={(e) => setFormData((prev) => ({ ...prev, per_user_limit: e.target.value }))}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Starts">
              <Input
                type="date"
                value={formData.starts_at}
                onChange={(e) => setFormData((prev) => ({ ...prev, starts_at: e.target.value }))}
              />
            </FormField>
            <FormField label="Expires">
              <Input
                type="date"
                value={formData.expires_at}
                onChange={(e) => setFormData((prev) => ({ ...prev, expires_at: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Status">
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

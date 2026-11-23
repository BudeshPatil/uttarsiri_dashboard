import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Languages } from 'lucide-react';
import productService from '@/services/product.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import FormField from '@/components/admin/FormField';
import Modal from '@/components/admin/Modal';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { getTranslationCompletion, withReviewMarker, getDisplayAliases } from '@/lib/i18nReview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const statusStyles = {
  reviewed: 'bg-green-100 text-green-800 border-green-200',
  complete: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  partial: 'bg-amber-100 text-amber-800 border-amber-200',
  incomplete: 'bg-red-50 text-red-700 border-red-200',
};

export default function TranslationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await productService.getAll({
        ...query,
        search: search || undefined,
      });
      setItems(response.data?.products || []);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination, search]);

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

  const summary = useMemo(() => {
    const stats = { reviewed: 0, complete: 0, partial: 0, incomplete: 0 };
    items.forEach((product) => {
      const completion = getTranslationCompletion(product);
      stats[completion.status] += 1;
    });
    return stats;
  }, [items]);

  const openEdit = (product) => {
    setEditing(product);
    setFormData({
      name_en: product.name_en || '',
      name_kn: product.name_kn || '',
      name_hi: product.name_hi || '',
      description_en: product.description_en || '',
      description_kn: product.description_kn || '',
      description_hi: product.description_hi || '',
      mark_reviewed: true,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      setSubmitting(true);
      const aliases = withReviewMarker(
        getDisplayAliases(editing.search_aliases || []),
        Boolean(formData.mark_reviewed),
      );

      await productService.update(editing.product_id, {
        name_en: formData.name_en,
        name_kn: formData.name_kn,
        name_hi: formData.name_hi,
        description_en: formData.description_en,
        description_kn: formData.description_kn,
        description_hi: formData.description_hi,
        search_aliases: aliases,
      });

      setSuccess(
        formData.mark_reviewed
          ? 'Translations saved and marked as manually reviewed'
          : 'Translations saved',
      );
      setEditing(null);
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to save translations');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Translations"
        description="Edit English, Kannada and Hindi product copy. Reviewed translations are protected from automatic overwrite during bulk import."
        onRefresh={fetchItems}
        isRefreshing={loading}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {Object.entries(summary).map(([key, value]) => (
          <div key={key} className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-gray-500">{key}</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:max-w-sm"
          />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>EN</TableHead>
                <TableHead>KN</TableHead>
                <TableHead>HI</TableHead>
                <TableHead>Completion</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">No products found</TableCell></TableRow>
              ) : items.map((product) => {
                const completion = getTranslationCompletion(product);
                return (
                  <TableRow key={product.product_id}>
                    <TableCell className="font-medium">{product.name_en}</TableCell>
                    <TableCell>{product.name_en ? '✓' : '—'}</TableCell>
                    <TableCell>{product.name_kn ? '✓' : '—'}</TableCell>
                    <TableCell>{product.name_hi ? '✓' : '—'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusStyles[completion.status]}>
                        {completion.percent}% · {completion.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(product)}>
                        <Languages className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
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
        open={Boolean(editing)}
        title={`Translate: ${editing?.name_en || ''}`}
        onClose={() => setEditing(null)}
        footer={(
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSave} disabled={submitting}>
              {submitting ? 'Saving...' : 'Save translations'}
            </Button>
          </>
        )}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Name (English)">
              <Input value={formData.name_en || ''} onChange={(e) => setFormData((prev) => ({ ...prev, name_en: e.target.value }))} />
            </FormField>
            <FormField label="Name (Kannada)">
              <Input value={formData.name_kn || ''} onChange={(e) => setFormData((prev) => ({ ...prev, name_kn: e.target.value }))} />
            </FormField>
            <FormField label="Name (Hindi)">
              <Input value={formData.name_hi || ''} onChange={(e) => setFormData((prev) => ({ ...prev, name_hi: e.target.value }))} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Description (English)">
              <Textarea rows={5} value={formData.description_en || ''} onChange={(e) => setFormData((prev) => ({ ...prev, description_en: e.target.value }))} />
            </FormField>
            <FormField label="Description (Kannada)">
              <Textarea rows={5} value={formData.description_kn || ''} onChange={(e) => setFormData((prev) => ({ ...prev, description_kn: e.target.value }))} />
            </FormField>
            <FormField label="Description (Hindi)">
              <Textarea rows={5} value={formData.description_hi || ''} onChange={(e) => setFormData((prev) => ({ ...prev, description_hi: e.target.value }))} />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={Boolean(formData.mark_reviewed)}
              onChange={(e) => setFormData((prev) => ({ ...prev, mark_reviewed: e.target.checked }))}
            />
            <CheckCircle2 className="w-4 h-4 text-green-700" />
            Mark as manually reviewed (protect from bulk auto-overwrite)
          </label>
        </form>
      </Modal>
    </div>
  );
}

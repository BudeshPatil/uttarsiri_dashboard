import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import categoryService from '@/services/category.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import StatusBadge from '@/components/admin/StatusBadge';
import Modal from '@/components/admin/Modal';
import FormField from '@/components/admin/FormField';
import ImageUploadField from '@/components/admin/ImageUploadField';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { uploadFile } from '@/lib/uploadHelpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getMediaUrl } from '@/config/api';

const emptyForm = {
  parent_category_id: null,
  name_en: '',
  name_kn: '',
  name_hi: '',
  description_en: '',
  description_kn: '',
  description_hi: '',
  image: '',
  display_order: 0,
  status: 'active',
};

export default function CategoriesPage() {
  const [items, setItems] = useState([]);
  const [allParents, setAllParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const parentOptions = useMemo(
    () => allParents.filter((item) => !editing || item.category_id !== editing.category_id),
    [allParents, editing],
  );

  const fetchParents = useCallback(async () => {
    try {
      const response = await categoryService.getAll({ limit: 200, parent_category_id: 'root' });
      setAllParents(response.data?.categories || []);
    } catch {
      setAllParents([]);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await categoryService.getAll({
        ...query,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search || undefined,
      });
      setItems(response.data?.categories || []);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination, statusFilter, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

  useEffect(() => {
    if (!success && !error) return undefined;
    const timer = setTimeout(() => {
      setSuccess('');
      setError('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [success, error]);

  const updateForm = (updates) => setFormData((prev) => ({ ...prev, ...updates }));

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setFormData(emptyForm);
  };

  const openCreate = (parentId = null) => {
    setEditing(null);
    const nextOrder = items.reduce((max, item) => Math.max(max, Number(item.display_order) || 0), 0) + 1;
    setFormData({ ...emptyForm, parent_category_id: parentId, display_order: nextOrder });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormData({
      parent_category_id: item.parent_category_id || null,
      name_en: item.name_en || '',
      name_kn: item.name_kn || '',
      name_hi: item.name_hi || '',
      description_en: item.description_en || '',
      description_kn: item.description_kn || '',
      description_hi: item.description_hi || '',
      image: item.image || '',
      display_order: item.display_order ?? 0,
      status: item.status || 'active',
    });
    setShowModal(true);
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadFile(file);
      updateForm({ image: url });
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      const payload = {
        ...formData,
        parent_category_id: formData.parent_category_id || null,
        display_order: Number(formData.display_order) || 0,
      };
      if (editing) {
        await categoryService.update(editing.category_id, payload);
        setSuccess('Category updated successfully');
      } else {
        await categoryService.create(payload);
        setSuccess('Category created successfully');
      }
      closeModal();
      fetchItems();
      fetchParents();
    } catch (err) {
      setError(err.message || 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category? Subcategories and assigned products must be cleared first.')) return;
    try {
      await categoryService.remove(id);
      setSuccess('Category deleted successfully');
      fetchItems();
      fetchParents();
    } catch (err) {
      setError(err.message || 'Failed to delete category');
    }
  };

  const parentName = (parentId) => {
    if (!parentId) return '—';
    const parent = allParents.find((item) => item.category_id === parentId)
      || items.find((item) => item.category_id === parentId);
    return parent?.name_en || parentId;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Categories"
        description="Manage grocery categories and subcategories in English, Kannada and Hindi"
        onRefresh={fetchItems}
        isRefreshing={loading}
        actions={(
          <Button onClick={() => openCreate(null)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Category
          </Button>
        )}
      />
      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:max-w-xs"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Name (EN)</TableHead>
                <TableHead className="hidden md:table-cell">Kannada</TableHead>
                <TableHead className="hidden lg:table-cell">Hindi</TableHead>
                <TableHead className="hidden sm:table-cell">Parent</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">No categories found</TableCell></TableRow>
              ) : items.map((item) => (
                <TableRow key={item.category_id}>
                  <TableCell>
                    {item.image ? (
                      <img src={getMediaUrl(item.image)} alt="" className="h-10 w-10 rounded-lg object-cover border" />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-green-50 border border-green-100" />
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{item.name_en}</TableCell>
                  <TableCell className="hidden md:table-cell">{item.name_kn || '—'}</TableCell>
                  <TableCell className="hidden lg:table-cell">{item.name_hi || '—'}</TableCell>
                  <TableCell className="hidden sm:table-cell text-gray-500">{parentName(item.parent_category_id)}</TableCell>
                  <TableCell>{item.display_order ?? 0}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" title="Add subcategory" onClick={() => openCreate(item.category_id)}>
                        <Plus className="w-4 h-4 text-green-700" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.category_id)}>
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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
        open={showModal}
        title={editing ? 'Edit Category' : formData.parent_category_id ? 'Add Subcategory' : 'Add Category'}
        onClose={closeModal}
        footer={(
          <>
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </>
        )}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Parent category">
            <Select
              value={formData.parent_category_id || 'root'}
              onValueChange={(value) => updateForm({ parent_category_id: value === 'root' ? null : value })}
            >
              <SelectTrigger><SelectValue placeholder="Root category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="root">Root category</SelectItem>
                {parentOptions.map((item) => (
                  <SelectItem key={item.category_id} value={item.category_id}>{item.name_en}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Name (English)" required>
              <Input value={formData.name_en} onChange={(e) => updateForm({ name_en: e.target.value })} required />
            </FormField>
            <FormField label="Name (Kannada)">
              <Input value={formData.name_kn} onChange={(e) => updateForm({ name_kn: e.target.value })} />
            </FormField>
            <FormField label="Name (Hindi)">
              <Input value={formData.name_hi} onChange={(e) => updateForm({ name_hi: e.target.value })} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Description (English)">
              <Textarea value={formData.description_en} onChange={(e) => updateForm({ description_en: e.target.value })} rows={3} />
            </FormField>
            <FormField label="Description (Kannada)">
              <Textarea value={formData.description_kn} onChange={(e) => updateForm({ description_kn: e.target.value })} rows={3} />
            </FormField>
            <FormField label="Description (Hindi)">
              <Textarea value={formData.description_hi} onChange={(e) => updateForm({ description_hi: e.target.value })} rows={3} />
            </FormField>
          </div>

          <ImageUploadField
            label="Category image"
            value={formData.image}
            onChange={(image) => updateForm({ image })}
            uploading={uploading}
            onUpload={handleUpload}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Display order">
              <Input
                type="number"
                value={formData.display_order}
                onChange={(e) => updateForm({ display_order: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <Select value={formData.status} onValueChange={(status) => updateForm({ status })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
        </form>
      </Modal>
    </div>
  );
}

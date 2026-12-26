import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import categoryService from '@/services/category.service';
import subcategoryService from '@/services/subcategory.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import StatusBadge from '@/components/admin/StatusBadge';
import Modal from '@/components/admin/Modal';
import FormField from '@/components/admin/FormField';
import ImageUploadField from '@/components/admin/ImageUploadField';
import GalleryUploadField from '@/components/admin/GalleryUploadField';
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
  parent_category_id: '',
  name_en: '',
  name_kn: '',
  name_hi: '',
  description_en: '',
  description_kn: '',
  description_hi: '',
  image: '',
  gallery_images: [],
  display_order: 0,
  status: 'active',
};

/** Subcategories only — each must belong to a root category. */
export default function SubcategoriesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const parentFromUrl = searchParams.get('parent') || 'all';

  const [items, setItems] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [parentFilter, setParentFilter] = useState(parentFromUrl);
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const parentMap = useMemo(() => {
    const map = new Map();
    parents.forEach((p) => map.set(p.category_id, p.name_en));
    return map;
  }, [parents]);

  const fetchParents = useCallback(async () => {
    try {
      const response = await categoryService.getAll({ limit: 200, parent_category_id: 'root' });
      setParents(response.data?.categories || []);
    } catch {
      setParents([]);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await subcategoryService.getAll({
        ...query,
        parent_category_id: parentFilter === 'all' ? undefined : parentFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search || undefined,
      });
      setItems(response.data?.subcategories || []);
      setPagination(response.data?.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load subcategories');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination, statusFilter, search, parentFilter]);

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    setParentFilter(parentFromUrl);
  }, [parentFromUrl]);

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

  const openCreate = () => {
    setEditing(null);
    const nextOrder = items.reduce((max, item) => Math.max(max, Number(item.display_order) || 0), 0) + 1;
    const defaultParent =
      parentFilter !== 'all'
        ? parentFilter
        : parents[0]?.category_id || '';
    setFormData({ ...emptyForm, parent_category_id: defaultParent, display_order: nextOrder });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormData({
      parent_category_id: item.parent_category_id || '',
      name_en: item.name_en || '',
      name_kn: item.name_kn || '',
      name_hi: item.name_hi || '',
      description_en: item.description_en || '',
      description_kn: item.description_kn || '',
      description_hi: item.description_hi || '',
      image: item.image || '',
      gallery_images: Array.isArray(item.gallery_images) ? item.gallery_images : [],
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

  const handleGalleryUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    try {
      setUploadingGallery(true);
      const urls = [];
      for (const file of files) {
        urls.push(await uploadFile(file));
      }
      setFormData((prev) => ({
        ...prev,
        gallery_images: [...(prev.gallery_images || []), ...urls],
      }));
    } catch (err) {
      setError(err.message || 'Gallery upload failed');
    } finally {
      setUploadingGallery(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.parent_category_id) {
      setError('Please select a parent category');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      const payload = {
        ...formData,
        display_order: Number(formData.display_order) || 0,
        gallery_images: Array.isArray(formData.gallery_images) ? formData.gallery_images : [],
      };
      if (editing) {
        await subcategoryService.update(editing.category_id, payload);
        setSuccess('Subcategory updated successfully');
      } else {
        await subcategoryService.create(payload);
        setSuccess('Subcategory created successfully');
      }
      closeModal();
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to save subcategory');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this subcategory? Reassign products first if it is in use.')) return;
    try {
      await subcategoryService.remove(id);
      setSuccess('Subcategory deleted successfully');
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to delete subcategory');
    }
  };

  const onParentFilterChange = (value) => {
    setParentFilter(value);
    if (value === 'all') {
      searchParams.delete('parent');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ parent: value }, { replace: true });
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Subcategories"
        description="Manage types under each category (for example Raw and Atta / ready). Each subcategory must belong to one category."
        onRefresh={fetchItems}
        isRefreshing={loading}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/categories')}>
              <Tags className="w-4 h-4 mr-2" />
              Categories
            </Button>
            <Button onClick={openCreate} disabled={!parents.length}>
              <Plus className="w-4 h-4 mr-2" />
              Add Subcategory
            </Button>
          </div>
        )}
      />
      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      {!parents.length && !loading ? (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Create at least one root category first, then add subcategories under it.
        </div>
      ) : null}

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Search subcategories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:max-w-xs"
          />
          <Select value={parentFilter} onValueChange={onParentFilterChange}>
            <SelectTrigger className="sm:w-56"><SelectValue placeholder="Parent category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {parents.map((p) => (
                <SelectItem key={p.category_id} value={p.category_id}>{p.name_en}</SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                <TableHead className="hidden md:table-cell">Parent category</TableHead>
                <TableHead className="hidden lg:table-cell">Kannada</TableHead>
                <TableHead className="hidden xl:table-cell">Hindi</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">No subcategories found</TableCell></TableRow>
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
                  <TableCell className="hidden md:table-cell text-gray-600">
                    {parentMap.get(item.parent_category_id) || '—'}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{item.name_kn || '—'}</TableCell>
                  <TableCell className="hidden xl:table-cell">{item.name_hi || '—'}</TableCell>
                  <TableCell>{item.display_order ?? 0}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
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
        title={editing ? 'Edit Subcategory' : 'Add Subcategory'}
        onClose={closeModal}
        footer={(
          <>
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </>
        )}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Parent category" required>
            <Select
              value={formData.parent_category_id || undefined}
              onValueChange={(value) => updateForm({ parent_category_id: value })}
            >
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {parents.map((item) => (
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
            label="Subcategory image"
            value={formData.image}
            onChange={(image) => updateForm({ image })}
            uploading={uploading}
            onUpload={handleUpload}
          />

          <GalleryUploadField
            label="Subcategory gallery images"
            hint="Additional images shown on subcategory pages. The main subcategory image stays separate."
            value={formData.gallery_images}
            onChange={(gallery_images) => updateForm({ gallery_images })}
            uploading={uploadingGallery}
            onUpload={handleGalleryUpload}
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

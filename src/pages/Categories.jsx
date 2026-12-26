import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, FolderTree } from 'lucide-react';
import categoryService from '@/services/category.service';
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

/** Root categories only — subcategories are managed on a separate page. */
export default function CategoriesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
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
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await categoryService.getAll({
        ...query,
        parent_category_id: 'root',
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
    setFormData({ ...emptyForm, display_order: nextOrder });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormData({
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
    try {
      setSubmitting(true);
      setError('');
      const payload = {
        ...formData,
        parent_category_id: null,
        display_order: Number(formData.display_order) || 0,
        gallery_images: Array.isArray(formData.gallery_images) ? formData.gallery_images : [],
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
    } catch (err) {
      setError(err.message || 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category? Remove its subcategories and reassign products first.')) return;
    try {
      await categoryService.remove(id);
      setSuccess('Category deleted successfully');
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to delete category');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Categories"
        description="Manage root grocery categories. Add types (Raw / Atta & ready) from Subcategories."
        onRefresh={fetchItems}
        isRefreshing={loading}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/subcategories')}>
              <FolderTree className="w-4 h-4 mr-2" />
              Subcategories
            </Button>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Add Category
            </Button>
          </div>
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
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">No categories found</TableCell></TableRow>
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
                  <TableCell>{item.display_order ?? 0}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Manage subcategories"
                        onClick={() => navigate(`/subcategories?parent=${item.category_id}`)}
                      >
                        <FolderTree className="w-4 h-4 text-green-700" />
                      </Button>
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
        title={editing ? 'Edit Category' : 'Add Category'}
        onClose={closeModal}
        footer={(
          <>
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
          </>
        )}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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

          <GalleryUploadField
            label="Category gallery images"
            hint="Additional images shown on category pages. The main category image stays separate."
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

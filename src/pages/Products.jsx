import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Upload, Power } from 'lucide-react';
import productService from '@/services/product.service';
import categoryService from '@/services/category.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import StatusBadge from '@/components/admin/StatusBadge';
import Pagination from '@/components/ui/pagination';
import usePaginationState from '@/hooks/usePaginationState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getMediaUrl } from '@/config/api';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selected, setSelected] = useState([]);
  const { page, limit, pagination, setPagination, changePage, changeLimit, query } = usePaginationState();

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((category) => [category.category_id, category.name_en])),
    [categories],
  );

  const fetchCategories = useCallback(async () => {
    try {
      const response = await categoryService.getAll({ limit: 200 });
      setCategories(response.data?.categories || []);
    } catch {
      setCategories([]);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await productService.getAll({
        ...query,
        include_variants: 'true',
        search: search || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        category_id: categoryFilter === 'all' ? undefined : categoryFilter,
      });
      setItems(response.data?.products || []);
      setPagination(response.data?.pagination);
      setSelected([]);
    } catch (err) {
      setError(err.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [query, setPagination, search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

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

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selected.length === items.length) setSelected([]);
    else setSelected(items.map((item) => item.product_id));
  };

  const primaryVariant = (product) => (product.variants || [])[0] || null;

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product and its variants?')) return;
    try {
      await productService.remove(id);
      setSuccess('Product deleted successfully');
      fetchItems();
    } catch (err) {
      setError(err.message || 'Failed to delete product');
    }
  };

  const handleBulkStatus = async (status) => {
    if (!selected.length) return;
    try {
      setError('');
      await Promise.all(selected.map((id) => productService.update(id, { status })));
      setSuccess(`Updated ${selected.length} product(s) to ${status}`);
      fetchItems();
    } catch (err) {
      setError(err.message || 'Bulk status update failed');
    }
  };

  const handleBulkDelete = async () => {
    if (!selected.length) return;
    if (!window.confirm(`Delete ${selected.length} selected product(s)?`)) return;
    try {
      await Promise.all(selected.map((id) => productService.remove(id)));
      setSuccess(`Deleted ${selected.length} product(s)`);
      fetchItems();
    } catch (err) {
      setError(err.message || 'Bulk delete failed');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Products"
        description="Catalogue of Uttar Siri grocery products, variants, pricing and stock"
        onRefresh={fetchItems}
        isRefreshing={loading}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/products/import')}>
              <Upload className="w-4 h-4 mr-2" />
              Bulk Import
            </Button>
            <Button onClick={() => navigate('/products/new')}>
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </div>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col xl:flex-row gap-3 xl:items-center xl:justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <Input
              placeholder="Search name, SKU, brand..."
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
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="sm:w-56"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.category_id} value={category.category_id}>
                    {category.name_en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => handleBulkStatus('active')}>
                <Power className="w-4 h-4 mr-1" />Activate
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBulkStatus('inactive')}>
                Deactivate
              </Button>
              <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                Delete ({selected.length})
              </Button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selected.length === items.length}
                    onChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead>Image</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8">No products found</TableCell></TableRow>
              ) : items.map((product) => {
                const variant = primaryVariant(product);
                const image = (product.product_images || [])[0];
                const categoryLabel = (product.category_ids || [])
                  .map((id) => categoryMap[id])
                  .filter(Boolean)
                  .join(', ') || '—';

                return (
                  <TableRow key={product.product_id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selected.includes(product.product_id)}
                        onChange={() => toggleSelect(product.product_id)}
                      />
                    </TableCell>
                    <TableCell>
                      {image ? (
                        <img src={getMediaUrl(image)} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-green-50 border border-green-100" />
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-gray-900">{product.name_en}</div>
                      <div className="text-xs text-gray-500">{product.brand || 'No brand'}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                    <TableCell className="hidden md:table-cell max-w-[180px] truncate">{categoryLabel}</TableCell>
                    <TableCell>
                      {variant ? `₹${Number(variant.selling_price).toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell>{variant ? variant.stock_quantity : '—'}</TableCell>
                    <TableCell><StatusBadge status={product.status} /></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/products/${product.product_id}/edit`)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(product.product_id)}>
                          <Trash2 className="w-4 h-4 text-red-600" />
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
    </div>
  );
}

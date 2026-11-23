import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Star } from 'lucide-react';
import productService from '@/services/product.service';
import categoryService from '@/services/category.service';
import inventoryService from '@/services/inventory.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import FormField from '@/components/admin/FormField';
import { uploadFile } from '@/lib/uploadHelpers';
import { getDisplayAliases } from '@/lib/i18nReview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getMediaUrl } from '@/config/api';

const UNITS = ['g', 'kg', 'ml', 'l', 'pack', 'piece', 'box', 'dozen'];

const emptyVariant = () => ({
  sku: '',
  weight: '',
  unit: 'g',
  selling_price: '',
  original_price: '',
  stock_quantity: 0,
  minimum_order_quantity: 1,
  status: 'active',
  variant_id: null,
  isNew: true,
});

const emptyForm = {
  name_en: '',
  name_kn: '',
  name_hi: '',
  sku: '',
  brand: '',
  category_id: '',
  subcategory_id: '',
  origin: '',
  description_en: '',
  description_kn: '',
  description_hi: '',
  product_images: [],
  ingredients: '',
  storage_instructions: '',
  shelf_life: '',
  search_aliases: '',
  is_featured: false,
  is_best_seller: false,
  status: 'draft',
  variants: [emptyVariant()],
};

export default function ProductFormPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const editMatch = location.pathname.match(/^\/products\/([^/]+)\/edit$/);
  const id = editMatch?.[1] || null;
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [existingAliases, setExistingAliases] = useState([]);

  const roots = useMemo(
    () => categories.filter((category) => !category.parent_category_id),
    [categories],
  );
  const children = useMemo(
    () => categories.filter((category) => category.parent_category_id === formData.category_id),
    [categories, formData.category_id],
  );

  useEffect(() => {
    const load = async () => {
      try {
        const response = await categoryService.getAll({ limit: 500 });
        setCategories(response.data?.categories || []);
      } catch (err) {
        setError(err.message || 'Failed to load categories');
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;

    const loadProduct = async () => {
      try {
        setLoading(true);
        const response = await productService.getById(id, { include_variants: 'true' });
        const product = response.data || {};
        const categoryIds = product.category_ids || [];
        const parent = categories.find((category) => categoryIds.includes(category.category_id) && !category.parent_category_id);
        const child = categories.find((category) => categoryIds.includes(category.category_id) && category.parent_category_id);

        // If categories not loaded yet, keep ids in subcategory/category heuristically
        let categoryId = parent?.category_id || '';
        let subcategoryId = child?.category_id || '';
        if (!categoryId && categoryIds[0]) {
          const first = categories.find((category) => category.category_id === categoryIds[0]);
          if (first?.parent_category_id) {
            categoryId = first.parent_category_id;
            subcategoryId = first.category_id;
          } else {
            categoryId = categoryIds[0];
            subcategoryId = categoryIds[1] || '';
          }
        }

        setExistingAliases(product.search_aliases || []);
        setFormData({
          name_en: product.name_en || '',
          name_kn: product.name_kn || '',
          name_hi: product.name_hi || '',
          sku: product.sku || '',
          brand: product.brand || '',
          category_id: categoryId,
          subcategory_id: subcategoryId,
          origin: product.origin || '',
          description_en: product.description_en || '',
          description_kn: product.description_kn || '',
          description_hi: product.description_hi || '',
          product_images: product.product_images || [],
          ingredients: product.ingredients || '',
          storage_instructions: product.storage_instructions || '',
          shelf_life: product.shelf_life || '',
          search_aliases: getDisplayAliases(product.search_aliases || []).join(', '),
          is_featured: Boolean(product.is_featured),
          is_best_seller: Boolean(product.is_best_seller),
          status: product.status || 'draft',
          variants: (product.variants || []).length
            ? product.variants.map((variant) => ({
                ...variant,
                isNew: false,
              }))
            : [emptyVariant()],
        });
      } catch (err) {
        setError(err.message || 'Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, isEdit, categories]);

  const updateForm = (updates) => setFormData((prev) => ({ ...prev, ...updates }));

  const updateVariant = (index, updates) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) => (i === index ? { ...variant, ...updates } : variant)),
    }));
  };

  const addVariant = () => {
    setFormData((prev) => ({ ...prev, variants: [...prev.variants, emptyVariant()] }));
  };

  const removeVariant = async (index) => {
    const variant = formData.variants[index];
    if (variant.variant_id && !variant.isNew) {
      if (!window.confirm('Delete this variant permanently?')) return;
      try {
        await productService.removeVariant(id, variant.variant_id);
      } catch (err) {
        setError(err.message || 'Failed to delete variant');
        return;
      }
    }
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    try {
      setUploading(true);
      const urls = [];
      for (const file of files) {
        urls.push(await uploadFile(file));
      }
      updateForm({ product_images: [...formData.product_images, ...urls] });
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const setPrimaryImage = (index) => {
    const images = [...formData.product_images];
    const [selected] = images.splice(index, 1);
    images.unshift(selected);
    updateForm({ product_images: images });
  };

  const removeImage = (index) => {
    updateForm({ product_images: formData.product_images.filter((_, i) => i !== index) });
  };

  const buildCategoryIds = () => {
    const ids = [];
    if (formData.category_id) ids.push(formData.category_id);
    if (formData.subcategory_id) ids.push(formData.subcategory_id);
    return [...new Set(ids)];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');

      const aliases = String(formData.search_aliases || '')
        .split(/[|,]/)
        .map((alias) => alias.trim())
        .filter(Boolean);

      const reviewMarkers = (existingAliases || []).filter((alias) => alias === '__i18n_reviewed');
      const payload = {
        name_en: formData.name_en,
        name_kn: formData.name_kn,
        name_hi: formData.name_hi,
        sku: formData.sku,
        brand: formData.brand,
        origin: formData.origin,
        description_en: formData.description_en,
        description_kn: formData.description_kn,
        description_hi: formData.description_hi,
        category_ids: buildCategoryIds(),
        product_images: formData.product_images,
        ingredients: formData.ingredients,
        storage_instructions: formData.storage_instructions,
        shelf_life: formData.shelf_life,
        search_aliases: [...aliases, ...reviewMarkers],
        is_featured: Boolean(formData.is_featured),
        is_best_seller: Boolean(formData.is_best_seller),
        status: formData.status,
      };

      if (!isEdit) {
        payload.variants = formData.variants.map((variant) => ({
          sku: variant.sku,
          weight: Number(variant.weight),
          unit: variant.unit,
          selling_price: Number(variant.selling_price),
          original_price: Number(variant.original_price || variant.selling_price),
          stock_quantity: Number(variant.stock_quantity) || 0,
          minimum_order_quantity: Number(variant.minimum_order_quantity) || 1,
          status: variant.status || 'active',
        }));

        const created = await productService.create(payload);
        setSuccess('Product created successfully');
        navigate(`/products/${created.data.product_id}/edit`);
        return;
      }

      await productService.update(id, payload);

      for (const variant of formData.variants) {
        const variantPayload = {
          sku: variant.sku,
          weight: Number(variant.weight),
          unit: variant.unit,
          selling_price: Number(variant.selling_price),
          original_price: Number(variant.original_price || variant.selling_price),
          minimum_order_quantity: Number(variant.minimum_order_quantity) || 1,
          status: variant.status || 'active',
        };

        if (variant.variant_id && !variant.isNew) {
          await productService.updateVariant(id, variant.variant_id, variantPayload);
          if (variant.stock_quantity !== undefined && variant.stock_quantity !== null) {
            await inventoryService.update(variant.variant_id, {
              available_stock: Number(variant.stock_quantity) || 0,
              reason: 'Updated from product form',
            });
          }
        } else {
          await productService.createVariant(id, {
            ...variantPayload,
            stock_quantity: Number(variant.stock_quantity) || 0,
          });
        }
      }

      setSuccess('Product updated successfully');
    } catch (err) {
      setError(err.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading product...</div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title={isEdit ? 'Edit Product' : 'Add Product'}
        description="Professional product form with multilingual content, images and variants"
        actions={(
          <Button variant="outline" onClick={() => navigate('/products')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to products
          </Button>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white rounded-2xl border border-gray-100 shadow-lg p-5 space-y-4">
          <h2 className="text-lg font-semibold text-green-800">A. Basic Information</h2>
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
            <FormField label="SKU" required>
              <Input value={formData.sku} onChange={(e) => updateForm({ sku: e.target.value })} required />
            </FormField>
            <FormField label="Brand">
              <Input value={formData.brand} onChange={(e) => updateForm({ brand: e.target.value })} />
            </FormField>
            <FormField label="Origin">
              <Input value={formData.origin} onChange={(e) => updateForm({ origin: e.target.value })} placeholder="North Karnataka" />
            </FormField>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Category" required>
              <Select
                value={formData.category_id || undefined}
                onValueChange={(category_id) => updateForm({ category_id, subcategory_id: '' })}
              >
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {roots.map((category) => (
                    <SelectItem key={category.category_id} value={category.category_id}>{category.name_en}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Subcategory">
              <Select
                value={formData.subcategory_id || 'none'}
                onValueChange={(value) => updateForm({ subcategory_id: value === 'none' ? '' : value })}
              >
                <SelectTrigger><SelectValue placeholder="Optional subcategory" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {children.map((category) => (
                    <SelectItem key={category.category_id} value={category.category_id}>{category.name_en}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 shadow-lg p-5 space-y-4">
          <h2 className="text-lg font-semibold text-green-800">B. Descriptions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="English description">
              <Textarea rows={5} value={formData.description_en} onChange={(e) => updateForm({ description_en: e.target.value })} />
            </FormField>
            <FormField label="Kannada description">
              <Textarea rows={5} value={formData.description_kn} onChange={(e) => updateForm({ description_kn: e.target.value })} />
            </FormField>
            <FormField label="Hindi description">
              <Textarea rows={5} value={formData.description_hi} onChange={(e) => updateForm({ description_hi: e.target.value })} />
            </FormField>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 shadow-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-green-800">C. Product Images</h2>
            <Button type="button" variant="outline" disabled={uploading} asChild>
              <label className="cursor-pointer">
                {uploading ? 'Uploading...' : 'Upload images'}
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
              </label>
            </Button>
          </div>
          {formData.product_images.length === 0 ? (
            <p className="text-sm text-gray-500">No images yet. First image becomes the primary image.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {formData.product_images.map((image, index) => (
                <div key={`${image}-${index}`} className="relative rounded-xl border overflow-hidden bg-gray-50">
                  <img src={getMediaUrl(image)} alt="" className="h-32 w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-black/50 text-white text-xs p-2 flex justify-between">
                    <button type="button" onClick={() => setPrimaryImage(index)} className="inline-flex items-center gap-1">
                      <Star className={`w-3 h-3 ${index === 0 ? 'fill-yellow-300 text-yellow-300' : ''}`} />
                      {index === 0 ? 'Primary' : 'Make primary'}
                    </button>
                    <button type="button" onClick={() => removeImage(index)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 shadow-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-green-800">D. Variants and Pricing</h2>
            <Button type="button" variant="outline" onClick={addVariant}>
              <Plus className="w-4 h-4 mr-2" />Add variant
            </Button>
          </div>
          <div className="space-y-4">
            {formData.variants.map((variant, index) => {
              const selling = Number(variant.selling_price) || 0;
              const original = Number(variant.original_price) || 0;
              const discount = original > selling && original > 0
                ? Math.round(((original - selling) / original) * 100)
                : 0;

              return (
                <div key={variant.variant_id || index} className="rounded-xl border border-green-100 bg-green-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-800">Variant {index + 1}</h3>
                    {formData.variants.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeVariant(index)}>
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <FormField label="Variant SKU" required>
                      <Input value={variant.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} required />
                    </FormField>
                    <FormField label="Weight / size" required>
                      <Input type="number" step="any" value={variant.weight} onChange={(e) => updateVariant(index, { weight: e.target.value })} required />
                    </FormField>
                    <FormField label="Unit" required>
                      <Select value={variant.unit} onValueChange={(unit) => updateVariant(index, { unit })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {UNITS.map((unit) => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField label="Stock quantity">
                      <Input type="number" value={variant.stock_quantity} onChange={(e) => updateVariant(index, { stock_quantity: e.target.value })} />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <FormField label="Selling price (₹)" required>
                      <Input type="number" step="any" value={variant.selling_price} onChange={(e) => updateVariant(index, { selling_price: e.target.value })} required />
                    </FormField>
                    <FormField label="Original price (₹)">
                      <Input type="number" step="any" value={variant.original_price} onChange={(e) => updateVariant(index, { original_price: e.target.value })} />
                    </FormField>
                    <FormField label="Discount">
                      <Input value={discount ? `${discount}%` : '—'} readOnly />
                    </FormField>
                    <FormField label="Min order qty">
                      <Input type="number" value={variant.minimum_order_quantity} onChange={(e) => updateVariant(index, { minimum_order_quantity: e.target.value })} />
                    </FormField>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 shadow-lg p-5 space-y-4">
          <h2 className="text-lg font-semibold text-green-800">E. Additional Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Ingredients">
              <Textarea rows={4} value={formData.ingredients} onChange={(e) => updateForm({ ingredients: e.target.value })} />
            </FormField>
            <FormField label="Storage instructions">
              <Textarea rows={4} value={formData.storage_instructions} onChange={(e) => updateForm({ storage_instructions: e.target.value })} />
            </FormField>
            <FormField label="Shelf life">
              <Input value={formData.shelf_life} onChange={(e) => updateForm({ shelf_life: e.target.value })} placeholder="e.g. 6 months" />
            </FormField>
          </div>
          <FormField label="Search aliases" hint="Comma or pipe separated. Used for multilingual search.">
            <Input value={formData.search_aliases} onChange={(e) => updateForm({ search_aliases: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Status">
              <Select value={formData.status} onValueChange={(status) => updateForm({ status })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <label className="flex items-center gap-2 text-sm text-gray-700 mt-8">
              <input type="checkbox" checked={formData.is_featured} onChange={(e) => updateForm({ is_featured: e.target.checked })} />
              Featured product
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 mt-8">
              <input type="checkbox" checked={formData.is_best_seller} onChange={(e) => updateForm({ is_best_seller: e.target.checked })} />
              Best seller
            </label>
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/products')}>Cancel</Button>
          <Button type="submit" disabled={submitting} className="bg-[#0e782c] hover:bg-[#0c6a27]">
            {submitting ? 'Saving...' : isEdit ? 'Update product' : 'Create product'}
          </Button>
        </div>
      </form>
    </div>
  );
}

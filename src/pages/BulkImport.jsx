import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileSpreadsheet, Upload } from 'lucide-react';
import categoryService from '@/services/category.service';
import productService from '@/services/product.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import {
  downloadProductTemplate,
  parseSpreadsheetFile,
  validateImportRows,
} from '@/lib/bulkImport';
import { isTranslationReviewed } from '@/lib/i18nReview';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

export default function BulkImportPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [existingSkus, setExistingSkus] = useState(new Set());
  const [existingProducts, setExistingProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [validated, setValidated] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [categoryResponse, productResponse] = await Promise.all([
          categoryService.getAll({ limit: 500 }),
          productService.getAll({ limit: 500 }),
        ]);
        const products = productResponse.data?.products || [];
        setCategories(categoryResponse.data?.categories || []);
        setExistingProducts(products);
        setExistingSkus(new Set(products.map((product) => String(product.sku || '').toUpperCase())));
      } catch (err) {
        setError(err.message || 'Failed to load import prerequisites');
      }
    };
    load();
  }, []);

  const validRows = useMemo(() => validated.filter((row) => row.valid), [validated]);
  const invalidRows = useMemo(() => validated.filter((row) => !row.valid), [validated]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      setSuccess('');
      setSummary(null);
      const parsed = await parseSpreadsheetFile(file);
      setRows(parsed);
      setValidated(validateImportRows(parsed, { categories, existingSkus }));
    } catch (err) {
      setError(err.message || 'Failed to parse file');
      setRows([]);
      setValidated([]);
    } finally {
      event.target.value = '';
    }
  };

  const handleImport = async () => {
    if (!validRows.length) {
      setError('No valid rows to import');
      return;
    }

    try {
      setImporting(true);
      setError('');
      let created = 0;
      let updated = 0;
      let skippedReviewed = 0;
      const failures = [];

      for (const row of validRows) {
        try {
          const existing = existingProducts.find(
            (product) => String(product.sku || '').toUpperCase() === row.payload.sku,
          );

          if (existing) {
            const reviewed = isTranslationReviewed(existing.search_aliases);
            const updatePayload = {
              name_en: row.payload.name_en,
              description_en: row.payload.description_en,
              brand: row.payload.brand,
              origin: row.payload.origin,
              ingredients: row.payload.ingredients,
              storage_instructions: row.payload.storage_instructions,
              shelf_life: row.payload.shelf_life,
              category_ids: row.payload.category_ids,
              status: row.payload.status,
              is_featured: row.payload.is_featured,
              is_best_seller: row.payload.is_best_seller,
            };

            if (reviewed) {
              updatePayload.name_kn = existing.name_kn;
              updatePayload.name_hi = existing.name_hi;
              updatePayload.description_kn = existing.description_kn;
              updatePayload.description_hi = existing.description_hi;
              updatePayload.search_aliases = existing.search_aliases;
              skippedReviewed += 1;
            } else {
              updatePayload.name_kn = row.payload.name_kn;
              updatePayload.name_hi = row.payload.name_hi;
              updatePayload.description_kn = row.payload.description_kn;
              updatePayload.description_hi = row.payload.description_hi;
              updatePayload.search_aliases = row.payload.search_aliases;
            }

            await productService.update(existing.product_id, updatePayload);
            updated += 1;
          } else {
            await productService.create(row.payload);
            created += 1;
          }
        } catch (err) {
          failures.push({ row: row.row, message: err.message || 'Import failed' });
        }
      }

      setSummary({
        total: validated.length,
        valid: validRows.length,
        invalid: invalidRows.length,
        created,
        updated,
        skippedReviewed,
        failures,
      });
      setSuccess(`Import finished. Created ${created}, updated ${updated}.`);
    } catch (err) {
      setError(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Bulk Import"
        description="Download a template, upload CSV/Excel, preview validation, then import valid grocery products"
        actions={(
          <Button variant="outline" onClick={() => navigate('/products')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to products
          </Button>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
          <FileSpreadsheet className="w-8 h-8 text-green-700 mb-3" />
          <h3 className="font-semibold text-gray-900">1. Template</h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">Includes multilingual and variant columns.</p>
          <Button onClick={downloadProductTemplate}>
            <Download className="w-4 h-4 mr-2" />
            Download CSV template
          </Button>
        </div>
        <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
          <Upload className="w-8 h-8 text-green-700 mb-3" />
          <h3 className="font-semibold text-gray-900">2. Upload</h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">CSV or Excel (.xlsx). Validated before import.</p>
          <Button variant="outline" asChild>
            <label className="cursor-pointer">
              Choose file
              <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFile} />
            </label>
          </Button>
        </div>
        <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900">3. Preview summary</h3>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span>Rows parsed</span><strong>{rows.length}</strong></div>
            <div className="flex justify-between text-green-700"><span>Valid</span><strong>{validRows.length}</strong></div>
            <div className="flex justify-between text-red-600"><span>Invalid</span><strong>{invalidRows.length}</strong></div>
          </div>
          <Button className="mt-4 w-full" disabled={!validRows.length || importing} onClick={handleImport}>
            {importing ? 'Importing...' : `Import ${validRows.length} valid row(s)`}
          </Button>
        </div>
      </div>

      {summary && (
        <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
          <div className="font-semibold mb-2">Import summary</div>
          <div>Created: {summary.created}</div>
          <div>Updated: {summary.updated}</div>
          <div>Protected reviewed translations: {summary.skippedReviewed}</div>
          <div>Invalid rows skipped: {summary.invalid}</div>
          {summary.failures?.length ? (
            <div className="mt-2">
              Failures:
              <ul className="list-disc ml-5">
                {summary.failures.map((failure) => (
                  <li key={`${failure.row}-${failure.message}`}>Row {failure.row}: {failure.message}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 font-medium">Validation preview</div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Row</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Name EN</TableHead>
                <TableHead>Variant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Errors</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {validated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    Upload a file to preview validation results
                  </TableCell>
                </TableRow>
              ) : validated.map((row) => (
                <TableRow key={row.row}>
                  <TableCell>{row.row}</TableCell>
                  <TableCell className="font-mono text-xs">{row.payload.sku || row.raw.sku}</TableCell>
                  <TableCell>{row.payload.name_en || row.raw.name_en}</TableCell>
                  <TableCell className="font-mono text-xs">{row.payload.variants?.[0]?.sku || row.raw.variant_sku}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={row.valid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}>
                      {row.valid ? 'valid' : 'invalid'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-red-600 max-w-md">
                    {row.errors.join('; ') || '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

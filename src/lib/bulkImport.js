const TEMPLATE_HEADERS = [
  'sku',
  'name_en',
  'name_kn',
  'name_hi',
  'description_en',
  'description_kn',
  'description_hi',
  'category_slugs',
  'brand',
  'origin',
  'ingredients',
  'storage_instructions',
  'shelf_life',
  'search_aliases',
  'status',
  'is_featured',
  'is_best_seller',
  'variant_sku',
  'weight',
  'unit',
  'selling_price',
  'original_price',
  'stock_quantity',
  'minimum_order_quantity',
];

const REQUIRED_FIELDS = ['sku', 'name_en', 'variant_sku', 'weight', 'unit', 'selling_price'];
const UNITS = new Set(['g', 'kg', 'ml', 'l', 'pack', 'piece', 'box', 'dozen']);

export function getTemplateHeaders() {
  return [...TEMPLATE_HEADERS];
}

export function escapeCsvValue(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function rowsToCsv(rows) {
  return rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n');
}

export function downloadTextFile(filename, content, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadProductTemplate() {
  const sample = [
    TEMPLATE_HEADERS,
    [
      'JOWAR-001',
      'Organic Jowar',
      'ಸಾವಯವ ಜೋಳ',
      'जैविक ज्वार',
      'North Karnataka jowar flour',
      '',
      '',
      'flour-rava',
      'Uttar Siri',
      'North Karnataka',
      'Jowar',
      'Store in a cool dry place',
      '6 months',
      'sorghum|ಜೋಳ',
      'active',
      'true',
      'false',
      'JOWAR-001-500G',
      '500',
      'g',
      '85',
      '99',
      '50',
      '1',
    ],
  ];
  downloadTextFile('uttarsiri-product-import-template.csv', rowsToCsv(sample));
}

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current);
  return cells;
}

export function parseCsv(text) {
  const lines = String(text || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (!lines.length) return [];

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  return lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    const row = { __row: index + 2 };
    headers.forEach((header, i) => {
      row[header] = values[i] != null ? String(values[i]).trim() : '';
    });
    return row;
  });
}

export async function parseSpreadsheetFile(file) {
  const name = String(file?.name || '').toLowerCase();

  if (name.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return parseCsv(text);
  }

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    return rows.map((row, index) => {
      const normalized = { __row: index + 2 };
      Object.entries(row).forEach(([key, value]) => {
        normalized[String(key).trim()] = value == null ? '' : String(value).trim();
      });
      return normalized;
    });
  }

  throw new Error('Unsupported file type. Upload a CSV or Excel (.xlsx) file.');
}

function toBoolean(value, fallback = false) {
  if (value === '' || value == null) return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return fallback;
}

export function validateImportRows(rows, { categories = [], existingSkus = new Set() } = {}) {
  const categoryBySlug = new Map(
    categories.map((category) => [String(category.category_slug || '').toLowerCase(), category]),
  );
  const seenSkus = new Set([...existingSkus].map((sku) => String(sku).toUpperCase()));
  const seenVariantSkus = new Set();

  return rows.map((row) => {
    const errors = [];

    REQUIRED_FIELDS.forEach((field) => {
      if (!String(row[field] || '').trim()) {
        errors.push(`${field} is required`);
      }
    });

    const sku = String(row.sku || '').trim().toUpperCase();
    const variantSku = String(row.variant_sku || '').trim().toUpperCase();
    const alreadyExists = Boolean(sku && existingSkus.has(sku));

    // Duplicate SKUs inside the file are invalid; existing DB SKUs become updates.
    if (sku && seenVariantSkus.has(`PRODUCT:${sku}`)) {
      errors.push(`Duplicate product SKU in file: ${sku}`);
    }

    if (variantSku && seenVariantSkus.has(variantSku)) {
      errors.push(`Duplicate variant SKU in file: ${variantSku}`);
    }

    const weight = Number(row.weight);
    const sellingPrice = Number(row.selling_price);
    const originalPrice = row.original_price === '' ? sellingPrice : Number(row.original_price);
    const stock = row.stock_quantity === '' ? 0 : Number(row.stock_quantity);
    const unit = String(row.unit || '').trim().toLowerCase();

    if (!Number.isFinite(weight) || weight <= 0) errors.push('weight must be a positive number');
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) errors.push('selling_price must be a valid number');
    if (!Number.isFinite(originalPrice) || originalPrice < 0) errors.push('original_price must be a valid number');
    if (!Number.isFinite(stock) || stock < 0) errors.push('stock_quantity must be a non-negative integer');
    if (unit && !UNITS.has(unit)) errors.push(`unit must be one of: ${[...UNITS].join(', ')}`);

    const categorySlugs = String(row.category_slugs || '')
      .split(/[|,]/)
      .map((slug) => slug.trim())
      .filter(Boolean);

    const categoryIds = [];
    categorySlugs.forEach((slug) => {
      const match = categoryBySlug.get(slug.toLowerCase());
      if (!match) errors.push(`Unknown category slug: ${slug}`);
      else categoryIds.push(match.category_id);
    });

    if (sku) seenVariantSkus.add(`PRODUCT:${sku}`);
    if (variantSku) seenVariantSkus.add(variantSku);

    const payload = {
      sku,
      name_en: row.name_en || '',
      name_kn: row.name_kn || '',
      name_hi: row.name_hi || '',
      description_en: row.description_en || '',
      description_kn: row.description_kn || '',
      description_hi: row.description_hi || '',
      category_ids: categoryIds,
      brand: row.brand || '',
      origin: row.origin || '',
      ingredients: row.ingredients || '',
      storage_instructions: row.storage_instructions || '',
      shelf_life: row.shelf_life || '',
      search_aliases: String(row.search_aliases || '')
        .split(/[|,]/)
        .map((alias) => alias.trim())
        .filter(Boolean),
      status: row.status || 'draft',
      is_featured: toBoolean(row.is_featured, false),
      is_best_seller: toBoolean(row.is_best_seller, false),
      variants: [
        {
          sku: variantSku,
          weight,
          unit,
          selling_price: sellingPrice,
          original_price: originalPrice,
          stock_quantity: Number.isFinite(stock) ? Math.trunc(stock) : 0,
          minimum_order_quantity: Math.max(1, Number(row.minimum_order_quantity) || 1),
        },
      ],
    };

    return {
      row: row.__row,
      raw: row,
      payload,
      errors,
      valid: errors.length === 0,
      alreadyExists,
    };
  });
}

export default {
  getTemplateHeaders,
  downloadProductTemplate,
  parseSpreadsheetFile,
  validateImportRows,
  rowsToCsv,
  downloadTextFile,
};

import { downloadTextFile, rowsToCsv } from '@/lib/bulkImport';

export async function downloadCsv(filename, columns, rows) {
  const content = rowsToCsv([columns, ...rows]);
  downloadTextFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, content);
}

export async function downloadExcel(filename, columns, rows, sheetName = 'Report') {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function formatInr(value) {
  const n = Number(value) || 0;
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

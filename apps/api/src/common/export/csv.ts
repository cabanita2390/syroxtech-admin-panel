import type { Response } from 'express';

/** Marca de orden de bytes (U+FEFF): Excel la usa para detectar que el CSV es UTF-8. */
const UTF8_BOM = String.fromCharCode(0xfeff);

/** Tope de filas por exportación: protege al servidor de descargas enormes. */
export const MAX_EXPORT_ROWS = 10_000;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

/** Textos que Excel interpretaría como fórmula (inyección CSV): se anteponen con '. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`;
  return /[",;\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV listo para Excel: UTF-8 con BOM (para que muestre bien los acentos), separador
 * coma, saltos CRLF y valores escapados. Los números van sin formato (punto decimal).
 */
export function toCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const lines = [
    columns.map((column) => cell(column.header)).join(','),
    ...rows.map((row) => columns.map((column) => cell(column.value(row))).join(',')),
  ];
  return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
}

/** Encabezados de descarga: `<nombre>-AAAA-MM-DD.csv`. */
export function setCsvDownload(res: Response, baseName: string): void {
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${baseName}-${date}.csv"`);
}

/** Fecha y hora en UTC sin segundos: `2026-11-27 14:05`. */
export const csvDateTime = (date: Date) => date.toISOString().slice(0, 16).replace('T', ' ');

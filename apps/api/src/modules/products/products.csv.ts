import type { CsvColumn } from '../../common/export/csv.js';
import type { BusinessCalendar } from '../../common/time/business-calendar.js';
import type { ProductGender, ProductStatus } from '../../generated/prisma/enums.js';
import type { ProductDto } from './dto/product.dto.js';

const GENDER: Record<ProductGender, string> = {
  MEN: 'Hombre',
  WOMEN: 'Mujer',
  KIDS: 'Niño',
  UNISEX: 'Unisex',
};
const STATUS: Record<ProductStatus, string> = { ACTIVE: 'Activo', INACTIVE: 'Inactivo' };

/** Columnas del CSV de productos (mismos textos que el panel). */
export const productsCsvColumns = (calendar: BusinessCalendar): CsvColumn<ProductDto>[] => [
  { header: 'Nombre', value: (p) => p.name },
  { header: 'Descripción', value: (p) => p.description },
  { header: 'Marca', value: (p) => p.brand.name },
  { header: 'Categoría', value: (p) => p.category?.name ?? '' },
  { header: 'Género', value: (p) => GENDER[p.gender] },
  { header: 'Precio', value: (p) => p.price },
  { header: 'Estado', value: (p) => STATUS[p.status] },
  { header: 'URL de imagen', value: (p) => p.imageUrl },
  { header: 'Creado', value: (p) => calendar.formatDateTime(p.createdAt) },
];

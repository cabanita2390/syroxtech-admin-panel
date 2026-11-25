import { type DataTableColumn, MediaCell, MoneyCell, StatusBadge } from '@/components/data-table';
import { PRODUCT_STATUS, type Product } from './api';

export const productColumns: DataTableColumn<Product>[] = [
  {
    id: 'name',
    header: 'Nombre',
    sortKey: 'name',
    cell: (product) => (
      <MediaCell src={product.imageUrl} title={product.name} subtitle={product.description} />
    ),
  },
  {
    id: 'category',
    header: 'Categoría',
    sortKey: 'category',
    className: 'hidden lg:table-cell',
    cell: (product) =>
      product.category?.name ?? <span className="text-muted-foreground">Sin categoría</span>,
  },
  {
    id: 'brand',
    header: 'Marca',
    sortKey: 'brand',
    className: 'hidden md:table-cell',
    cell: (product) => product.brand.name,
  },
  {
    id: 'price',
    header: 'Precio',
    sortKey: 'price',
    align: 'right',
    cell: (product) => <MoneyCell amount={product.price} />,
  },
  {
    id: 'status',
    header: 'Estado',
    sortKey: 'status',
    cell: (product) => <StatusBadge value={product.status} map={PRODUCT_STATUS} />,
  },
];

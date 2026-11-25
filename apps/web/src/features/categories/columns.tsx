import { type DataTableColumn, Pill } from '@/components/data-table';
import type { Category } from './api';

export const categoryColumns: DataTableColumn<Category>[] = [
  {
    id: 'position',
    header: 'Posición',
    sortKey: 'position',
    className: 'w-28',
    cell: (category) => <span className="tabular-nums">{category.position}</span>,
  },
  {
    id: 'name',
    header: 'Nombre',
    sortKey: 'name',
    cell: (category) => <span className="font-medium">{category.name}</span>,
  },
  {
    id: 'subcategories',
    header: 'Subcategorías',
    sortKey: 'subcategoriesCount',
    cell: ({ subcategoriesCount: count }) => (
      <Pill variant="outline">
        {count} {count === 1 ? 'subcategoría' : 'subcategorías'}
      </Pill>
    ),
  },
  {
    id: 'parent',
    header: 'Categoría Padre',
    sortKey: 'parent',
    cell: ({ parent }) =>
      parent ? <Pill variant="info">{parent.name}</Pill> : <Pill variant="success">Principal</Pill>,
  },
];

'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PaginationMeta } from '@/lib/api/types';
import { PAGE_SIZES } from './use-table-state';

interface DataTablePaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function DataTablePagination({
  meta,
  onPageChange,
  onPageSizeChange,
}: DataTablePaginationProps) {
  const { page, pageSize, totalPages } = meta;
  const lastPage = Math.max(totalPages, 1);

  return (
    <div className="flex flex-wrap items-center justify-end gap-4 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Filas por página</span>
        <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
          <SelectTrigger size="sm" className="w-18" aria-label="Filas por página">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <span className="tabular-nums">
        Página {Math.min(page, lastPage)} de {lastPage}
      </span>
      <div className="flex items-center gap-1">
        <PageButton label="Primera página" disabled={page <= 1} onClick={() => onPageChange(1)}>
          <ChevronsLeft className="size-4" />
        </PageButton>
        <PageButton
          label="Página anterior"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
        </PageButton>
        <PageButton
          label="Página siguiente"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="size-4" />
        </PageButton>
        <PageButton
          label="Última página"
          disabled={page >= lastPage}
          onClick={() => onPageChange(lastPage)}
        >
          <ChevronsRight className="size-4" />
        </PageButton>
      </div>
    </div>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      className="size-8"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
    >
      {children}
    </Button>
  );
}

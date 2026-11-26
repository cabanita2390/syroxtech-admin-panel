'use client';

import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useReturnTo } from '@/hooks/use-return-to';
import { getErrorMessage } from '@/lib/api/errors';
import { products } from './api';
import { ProductForm } from './product-form';

/** Carga el producto y muestra el formulario de edición (con estados de carga y error). */
export function EditProduct({ id }: { id: string }) {
  const { data, isPending, isError, error } = products.useOne(id);
  const listHref = useReturnTo('/productos');

  if (isPending) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <AlertCircle className="size-6 text-destructive" />
        <p className="font-medium">{getErrorMessage(error)}</p>
        <Button variant="outline" asChild>
          <Link href={listHref}>Volver a productos</Link>
        </Button>
      </div>
    );
  }
  return <ProductForm product={data} />;
}

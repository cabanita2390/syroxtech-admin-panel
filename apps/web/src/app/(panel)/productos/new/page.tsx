import type { Metadata } from 'next';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { ProductForm } from '@/features/products/product-form';

export const metadata: Metadata = { title: 'Crear Producto' };

export default function Page() {
  return (
    <>
      <PageHeader title="Crear Producto" />
      <PageCard>
        <ProductForm />
      </PageCard>
    </>
  );
}

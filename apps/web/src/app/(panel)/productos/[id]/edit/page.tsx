import type { Metadata } from 'next';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { EditProduct } from '@/features/products/edit-product';

export const metadata: Metadata = { title: 'Editar Producto' };

export default async function Page({ params }: PageProps<'/productos/[id]/edit'>) {
  const { id } = await params;
  return (
    <>
      <PageHeader title="Editar Producto" />
      <PageCard>
        <EditProduct id={id} />
      </PageCard>
    </>
  );
}

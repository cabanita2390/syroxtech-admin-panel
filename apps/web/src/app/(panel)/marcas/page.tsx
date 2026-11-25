import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BrandsPage } from '@/features/brands/brands-page';

export const metadata: Metadata = { title: 'Marcas' };

export default function Page() {
  return (
    <Suspense>
      <BrandsPage />
    </Suspense>
  );
}

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CategoriesPage } from '@/features/categories/categories-page';

export const metadata: Metadata = { title: 'Categorías' };

export default function Page() {
  return (
    <Suspense>
      <CategoriesPage />
    </Suspense>
  );
}

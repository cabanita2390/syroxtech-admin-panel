'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import {
  ComboboxField,
  Form,
  FormRootError,
  MoneyField,
  SelectField,
  TextareaField,
  TextField,
} from '@/components/form';
import { Button } from '@/components/ui/button';
import { useReturnTo } from '@/hooks/use-return-to';
import { useBrandOptions } from '@/features/brands/api';
import { useCategoryOptions } from '@/features/categories/api';
import {
  GENDER_LABELS,
  PRODUCT_STATUS,
  type Product,
  type ProductGender,
  type ProductStatus,
  products,
} from './api';
import {
  emptyProduct,
  type ProductFormValues,
  productSchema,
  toProductInput,
  toProductValues,
} from './schema';

const genderOptions = (Object.keys(GENDER_LABELS) as ProductGender[]).map((value) => ({
  value,
  label: GENDER_LABELS[value],
}));
const statusOptions = (Object.keys(PRODUCT_STATUS) as ProductStatus[]).map((value) => ({
  value,
  label: PRODUCT_STATUS[value].label,
}));

interface ProductFormProps {
  /** Producto a editar; sin él, el formulario crea uno nuevo. */
  product?: Product;
  /** Valores iniciales al crear (por ejemplo, una propuesta del asistente de IA). */
  initialValues?: Partial<ProductFormValues>;
  /** Etiqueta de la marca de `initialValues.brandId`, para mostrarla sin buscar. */
  initialBrand?: { id: string; name: string } | null;
  /** Modo diálogo: en lugar de volver al listado, avisa al terminar o al cancelar. */
  onDone?: (product: Product) => void;
  onCancel?: () => void;
}

/** Formulario de producto (crear y editar), con los mismos campos reutilizables que los diálogos. */
export function ProductForm({
  product,
  initialValues,
  initialBrand,
  onDone,
  onCancel,
}: ProductFormProps) {
  const router = useRouter();
  // Al guardar o cancelar se vuelve al listado con los filtros que tenía.
  const listHref = useReturnTo('/productos');
  const create = products.useCreate();
  const update = products.useUpdate();
  const categoryOptions = useCategoryOptions();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: product ? toProductValues(product) : { ...emptyProduct, ...initialValues },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = async (values: ProductFormValues) => {
    const input = toProductInput(values);
    const saved = product
      ? await update.mutateAsync({ id: product.id, input })
      : await create.mutateAsync(input);
    if (onDone) onDone(saved);
    else router.push(listHref);
  };

  return (
    <Form form={form} onSubmit={onSubmit} className="grid gap-8">
      <FormRootError />
      <section className="grid gap-4">
        <h2 className="text-base font-semibold">Información Básica del Producto</h2>
        <TextField
          name="name"
          label="Nombre del Producto"
          placeholder="Nombre del producto"
          required
        />
        <TextareaField
          name="description"
          label="Descripción"
          placeholder="Descripción detallada del producto"
        />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <SelectField
            name="gender"
            label="Género"
            placeholder="Selecciona un género"
            options={genderOptions}
            required
          />
          <ComboboxField
            name="brandId"
            label="Marca"
            placeholder="Buscar marca…"
            searchPlaceholder="Buscar marca…"
            emptyText="No hay marcas con ese nombre"
            useOptions={useBrandOptions}
            initialOption={
              product
                ? { value: product.brand.id, label: product.brand.name }
                : initialBrand
                  ? { value: initialBrand.id, label: initialBrand.name }
                  : null
            }
            required
          />
          <SelectField
            name="categoryId"
            label="Categoría"
            options={categoryOptions}
            nullOption="Sin categoría"
          />
          <SelectField name="status" label="Estado" options={statusOptions} required />
          <MoneyField name="price" label="Precio" placeholder="0.00" required />
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="text-base font-semibold">Imagen del Producto</h2>
        <div className="flex items-start gap-4">
          <ImagePreview />
          <TextField
            name="imageUrl"
            type="url"
            label="URL de la imagen"
            placeholder="https://…"
            description="Opcional. Se muestra como miniatura en el listado."
            className="flex-1"
          />
        </div>
      </section>

      <div className="flex justify-end gap-2 border-t pt-6">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        ) : (
          <Button type="button" variant="outline" asChild>
            <Link href={listHref}>Cancelar</Link>
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {product ? 'Guardar cambios' : 'Crear Producto'}
        </Button>
      </div>
    </Form>
  );
}

/** Vista previa de la URL de imagen mientras se escribe. */
function ImagePreview() {
  const url = useWatch<ProductFormValues, 'imageUrl'>({ name: 'imageUrl' });
  const valid = /^https?:\/\/\S+$/.test(url ?? '');
  return (
    <div className="mt-6 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted text-xs text-muted-foreground">
      {valid ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Vista previa" className="size-full object-cover" />
      ) : (
        'Sin imagen'
      )}
    </div>
  );
}

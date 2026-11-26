import { expect, type Page, test } from '@playwright/test';
import { uniqueSuffix } from './helpers';

const rowOf = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByText(name, { exact: true }) });

async function search(page: Page, term: string) {
  await page.getByPlaceholder(/buscar/i).fill(term);
  // La búsqueda (con debounce) queda en la URL.
  await expect.poll(() => new URL(page.url()).searchParams.get('search')).toBe(term);
}

test.describe('Categorías', () => {
  test('crear, editar y eliminar una categoría', async ({ page }) => {
    const name = `E2E Categoría ${uniqueSuffix()}`;
    const renamed = `${name} editada`;
    await page.goto('/categorias');

    // Crear
    await page.getByRole('button', { name: 'Nueva Categoría' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nombre').fill(name);
    await dialog.getByRole('button', { name: 'Crear' }).click();
    await expect(page.getByText('Categoría creada')).toBeVisible();
    await expect(dialog).toBeHidden();

    await search(page, name);
    await expect(rowOf(page, name)).toBeVisible();
    await expect(rowOf(page, name)).toContainText('Principal');

    // Editar
    await rowOf(page, name).getByRole('button', { name: 'Editar' }).click();
    await dialog.getByLabel('Nombre').fill(renamed);
    await dialog.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Categoría actualizada')).toBeVisible();
    await expect(rowOf(page, renamed)).toBeVisible();

    // Eliminar
    await rowOf(page, renamed).getByRole('button', { name: 'Eliminar' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
    await expect(page.getByText('Categoría eliminada')).toBeVisible();
    await expect(rowOf(page, renamed)).toHaveCount(0);
  });

  test('valida el formulario antes de enviar', async ({ page }) => {
    await page.goto('/categorias');
    await page.getByRole('button', { name: 'Nueva Categoría' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Crear' }).click();
    await expect(dialog.getByText(/obligatorio/i)).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test('eliminar una categoría con subcategorías se bloquea con un mensaje claro (409)', async ({
    page,
  }) => {
    await page.goto('/categorias');
    await search(page, 'Hombre');
    await rowOf(page, 'Hombre').getByRole('button', { name: 'Eliminar' }).click();

    const confirm = page.getByRole('alertdialog');
    await confirm.getByRole('button', { name: 'Eliminar' }).click();
    await expect(confirm.getByRole('alert')).toContainText(
      'No se puede eliminar "Hombre" porque tiene',
    );
    // El diálogo sigue abierto y la categoría no se borró.
    await confirm.getByRole('button', { name: 'Cancelar' }).click();
    await expect(rowOf(page, 'Hombre')).toBeVisible();
  });
});

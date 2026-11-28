import { expect, test } from '@playwright/test';
import { uniqueSuffix } from './helpers';

test.describe('Ventas', () => {
  test('generar una venta: el servidor calcula el total y aparece en el listado y en el detalle', async ({
    page,
  }) => {
    const suffix = uniqueSuffix();
    const customer = `Cliente E2E ${suffix}`;
    await page.goto('/ventas');

    await page.getByRole('button', { name: 'Generar Venta' }).click();
    // Por nombre: el popover del combobox de productos también es role="dialog" y,
    // mientras termina su animación de cierre, convive con el modal.
    const dialog = page.getByRole('dialog', { name: 'Generar Venta' });
    await dialog.getByLabel('Nombre').fill(customer);
    await dialog.getByLabel('Email').fill(`e2e-${suffix}@example.com`);

    await dialog.getByRole('combobox', { name: 'Producto' }).click();
    await page.getByPlaceholder('Buscar producto activo…').fill('Runner');
    await page.getByRole('option', { name: /Tenis Runner Pro/ }).click();
    await dialog.getByLabel('Cantidad').fill('2');

    await dialog.getByRole('button', { name: 'Generar Venta' }).click();
    await expect(page.getByText('Venta creada')).toBeVisible();
    await expect(dialog).toBeHidden();

    // La venta nueva queda primera (orden por fecha descendente).
    const firstRow = page.getByRole('row').nth(1);
    await expect(firstRow).toContainText(customer);
    await expect(firstRow).toContainText('En Preparación');

    // Detalle: precio congelado (seed: $1,299.00) × 2 = total calculado por el API.
    await firstRow.getByRole('button', { name: 'Ver detalle' }).click();
    const detail = page.getByRole('dialog', { name: 'Detalle de la venta' });
    await expect(detail.getByRole('row', { name: /Tenis Runner Pro/ })).toContainText('$1,299.00');
    await expect(detail.locator('tfoot')).toContainText('$2,598.00');
    await expect(page).toHaveURL(/venta=/);
  });

  test('el Inicio refleja la venta en ventas recientes', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Ventas Recientes' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Ver detalle de la orden/ }).first()).toBeVisible();
    await expect(page.getByText('Productos Más Vendidos')).toBeVisible();
  });
});

import { expect, test } from '@playwright/test';
import { uniqueSuffix } from './helpers';

test.describe('Gestionar Orden', () => {
  test('cambiar el estado con nota: En Preparación → Enviado → Entregado, con historial', async ({
    page,
  }) => {
    // Venta nueva por el BFF (con la sesión de la cookie), para no depender del seed.
    const suffix = uniqueSuffix();
    const products = await page.request.get('/api/proxy/products?search=Runner&status=ACTIVE');
    const productId = ((await products.json()) as { data: { id: string }[] }).data[0].id;
    const created = await page.request.post('/api/proxy/sales', {
      data: {
        customer: { name: `Orden E2E ${suffix}`, email: `orden-${suffix}@example.com` },
        paymentMethod: 'CARD',
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(created.ok()).toBe(true);
    const saleId = ((await created.json()) as { id: string }).id;

    await page.goto(`/ventas?venta=${saleId}`);
    const detail = page.getByRole('dialog', { name: 'Detalle de la venta' });
    const history = detail.getByRole('list', { name: 'Historial de estados' });
    await expect(history.getByRole('listitem')).toHaveCount(1); // solo "Venta creada"

    // Enviado (primera opción permitida) con una nota.
    await expect(detail.getByRole('combobox', { name: 'Cambiar estado a' })).toHaveText('Enviado');
    await detail.getByLabel('Nota (opcional)').fill('Guía 987 de DHL');
    await detail.getByRole('button', { name: 'Actualizar estado' }).click();
    await expect(page.getByText('Estado actualizado a "Enviado"')).toBeVisible();
    await expect(history.getByRole('listitem')).toHaveCount(2);
    await expect(history.getByRole('listitem').nth(1)).toContainText('Guía 987 de DHL');
    await expect(history.getByRole('listitem').nth(1)).toContainText('Administrador');

    // Entregado: elegir la opción y confirmar.
    await detail.getByRole('combobox', { name: 'Cambiar estado a' }).click();
    await page.getByRole('option', { name: 'Entregado' }).click();
    await detail.getByRole('button', { name: 'Actualizar estado' }).click();
    await expect(page.getByText('Estado actualizado a "Entregado"')).toBeVisible();
    await expect(history.getByRole('listitem')).toHaveCount(3);
    await expect(detail.getByText(/estado final \(Entregado\)/)).toBeVisible();
    await expect(detail.getByRole('button', { name: 'Actualizar estado' })).toHaveCount(0);

    // El listado refleja el estado nuevo.
    await page.keyboard.press('Escape');
    await page.getByPlaceholder('Buscar por cliente o email…').fill(`Orden E2E ${suffix}`);
    await expect(page.getByRole('row').nth(1)).toContainText('Entregado');
  });

  test('cancelar muestra el aviso y el botón destructivo', async ({ page }) => {
    const suffix = uniqueSuffix();
    const products = await page.request.get('/api/proxy/products?search=Runner&status=ACTIVE');
    const productId = ((await products.json()) as { data: { id: string }[] }).data[0].id;
    const created = await page.request.post('/api/proxy/sales', {
      data: {
        customer: { name: `Cancelar E2E ${suffix}`, email: `cancelar-${suffix}@example.com` },
        paymentMethod: 'CASH',
        items: [{ productId, quantity: 1 }],
      },
    });
    const saleId = ((await created.json()) as { id: string }).id;

    await page.goto(`/ventas?venta=${saleId}`);
    const detail = page.getByRole('dialog', { name: 'Detalle de la venta' });
    await detail.getByRole('combobox', { name: 'Cambiar estado a' }).click();
    await page.getByRole('option', { name: 'Cancelado' }).click();
    await expect(detail.getByText(/Cancelar es definitivo/)).toBeVisible();
    await detail.getByLabel('Nota (opcional)').fill('El cliente se arrepintió');
    await detail.getByRole('button', { name: 'Cancelar venta' }).click();
    await expect(page.getByText('Estado actualizado a "Cancelado"')).toBeVisible();
    await expect(detail.getByText(/estado final \(Cancelado\)/)).toBeVisible();
  });
});

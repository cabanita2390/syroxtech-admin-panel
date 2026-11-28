import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const BOM = String.fromCharCode(0xfeff);

test.describe('Exportar y gráfico', () => {
  test('exportar productos descarga un CSV con la búsqueda actual', async ({ page }) => {
    await page.goto('/productos');
    await page.getByPlaceholder('Buscar productos por nombre…').fill('Runner');
    await expect(page).toHaveURL(/search=Runner/);

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar CSV' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^productos-\d{4}-\d{2}-\d{2}\.csv$/);

    const text = await readFile(await download.path(), 'utf8');
    expect(text.startsWith(BOM)).toBe(true);
    const [header, ...rows] = text.replace(BOM, '').trimEnd().split('\r\n');
    expect(header.startsWith('Nombre,Descripción,Marca')).toBe(true);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toMatch(/Runner/i);
  });

  test('exportar ventas descarga un CSV con encabezados en español', async ({ page }) => {
    await page.goto('/ventas');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar CSV' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^ventas-\d{4}-\d{2}-\d{2}\.csv$/);
    const text = await readFile(await download.path(), 'utf8');
    expect(text.replace(BOM, '').split('\r\n')[0]).toBe(
      'N.º de orden,Fecha (UTC),Cliente,Email,Estado,Método de pago,Pago,Unidades,Total',
    );
  });

  test('Inicio muestra el gráfico de ingresos por día', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Ingresos por día' })).toBeVisible();
    await expect(
      page.getByRole('figure', { name: 'Ingresos por día' }).locator('svg').first(),
    ).toBeVisible();
  });
});

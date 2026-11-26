import { expect, test } from '@playwright/test';
import { ADMIN } from './helpers';

/**
 * Bug 2 de la prueba manual: con el API apagado la web se caía.
 * Este servidor de Next (puerto 3302) apunta a un API que no responde.
 */
const WEB_WITHOUT_API = 'http://localhost:3302';

test.describe('API caído', () => {
  test('el login muestra un mensaje claro en lugar de fallar', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto(`${WEB_WITHOUT_API}/login`);
    await page.getByLabel('Correo electrónico').fill(ADMIN.email);
    await page.getByLabel('Contraseña').fill(ADMIN.password);
    await page.getByRole('button', { name: 'Enviar' }).click();

    await expect(
      page.locator('form').getByText('No se pudo conectar con el servidor'),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await context.close();
  });

  test('con sesión, el panel muestra "Servidor no disponible" con Reintentar', async ({ page }) => {
    // La cookie de sesión del setup vale para localhost en cualquier puerto.
    await page.goto(`${WEB_WITHOUT_API}/`);

    await expect(page.getByRole('heading', { name: 'Servidor no disponible' })).toBeVisible();
    const retry = page.getByRole('button', { name: 'Reintentar' });
    await expect(retry).toBeVisible();

    // Reintentar con el API todavía caído no rompe la página: sigue el mismo estado.
    await retry.click();
    await expect(page.getByRole('heading', { name: 'Servidor no disponible' })).toBeVisible();
  });
});

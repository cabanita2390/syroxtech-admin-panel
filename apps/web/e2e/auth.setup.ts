import { expect, test as setup } from '@playwright/test';
import { ADMIN, login } from './helpers';

/** Inicia sesión una vez y guarda la cookie para el resto de los tests. */
setup('iniciar sesión como admin', async ({ page }) => {
  await login(page, ADMIN);
  await expect(page.getByRole('heading', { name: 'Inicio', level: 1 })).toBeVisible();
  await page.context().storageState({ path: 'e2e/.auth/admin.json' });
});

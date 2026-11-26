import { expect, test } from '@playwright/test';
import { ADMIN, login } from './helpers';

// Estos tests manejan su propia sesión: arrancan sin cookie.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login y redirecciones', () => {
  test('sin sesión redirige al login y, al entrar, vuelve a la página pedida', async ({ page }) => {
    await page.goto('/categorias');
    await expect(page).toHaveURL(/\/login\?next=%2Fcategorias$/);

    await login(page, ADMIN, page.url());
    await expect(page).toHaveURL('/categorias');
    await expect(page.getByRole('heading', { name: 'Categorías', level: 1 })).toBeVisible();
  });

  test('credenciales inválidas muestran un error claro', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico').fill(ADMIN.email);
    await page.getByLabel('Contraseña').fill('contraseña-incorrecta');
    await page.getByRole('button', { name: 'Enviar' }).click();

    await expect(page.locator('form').getByText('Correo o contraseña incorrectos')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('con sesión, /login redirige al Inicio', async ({ page }) => {
    await login(page);
    await page.goto('/login');
    await expect(page).toHaveURL('/');
  });
});

test.describe('Cerrar sesión', () => {
  // Bug 1 de la prueba manual: después de salir, "Atrás" mostraba el panel desde la caché.
  test('después de salir, Atrás no vuelve a mostrar el panel', async ({ page }) => {
    await login(page);
    await page.goto('/ventas');
    await expect(page.getByText(/Mostrando \d+ de \d+/)).toBeVisible();

    await page.getByRole('button', { name: 'Menú de usuario' }).click();
    await page.getByRole('menuitem', { name: 'Salir' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goBack();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Ventas', level: 1 })).toBeHidden();

    await page.goto('/ventas');
    await expect(page).toHaveURL(/\/login\?next=%2Fventas$/);
  });
});

test.describe('Aviso de cookies', () => {
  test('el login informa la cookie de sesión y enlaza a la página de privacidad', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByText(/Usamos una única cookie/)).toBeVisible();
    // Es informativo: no hay banner ni botón de "Aceptar".
    await expect(page.getByRole('button', { name: /aceptar/i })).toHaveCount(0);

    await page.getByRole('link', { name: 'Más información' }).click();
    await expect(page).toHaveURL('/privacidad');
    // Pública: se ve sin sesión.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/admin_session/).first()).toBeVisible();
  });
});

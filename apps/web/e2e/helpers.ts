import { expect, type Page } from '@playwright/test';

export const ADMIN = { email: 'admin@admin.com', password: 'Admin123!' };

/** Completa el login y espera a salir de /login. */
export async function login(page: Page, credentials = ADMIN, path = '/login') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(credentials.email);
  await page.getByLabel('Contraseña').fill(credentials.password);
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Sufijo único por corrida para no chocar con datos de corridas anteriores. */
export const uniqueSuffix = () => Date.now().toString(36).slice(-5);

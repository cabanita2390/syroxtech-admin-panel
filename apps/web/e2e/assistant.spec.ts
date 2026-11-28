import { expect, test } from '@playwright/test';

test.describe('Asistente de IA', () => {
  test('sin clave configurada avisa que no está disponible y el panel sigue funcionando', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Asistente' }).click();

    const panel = page.getByRole('dialog', { name: 'Asistente' });
    await expect(panel.getByText(/no está disponible en este entorno/)).toBeVisible();
    await expect(panel.getByLabel('Mensaje para el asistente')).toBeDisabled();
    await expect(panel.getByText(/Respuestas generadas por IA/)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await page.getByRole('link', { name: 'Ventas' }).first().click();
    await expect(page).toHaveURL(/\/ventas/);
    await expect(page.getByRole('heading', { level: 1, name: 'Ventas' })).toBeVisible();
  });
});

import { expect, test } from '@playwright/test';

async function signIn(page: import('@playwright/test').Page, plate = 'BC 12 XY GP') {
  await page.goto('/#/');
  await page.getByLabel('Plate number').fill(plate);
  await page.getByRole('button', { name: /Track my car/ }).click();
  await expect(page.getByRole('heading', { name: 'Toyota Hilux 2.4 GD-6' })).toBeVisible();
}

test('customer views a past service record', async ({ page }) => {
  await signIn(page);

  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByRole('heading', { name: 'Service history' })).toBeVisible();
  await expect(page.getByText('Brake overhaul')).toBeVisible();

  await page.getByText('Brake overhaul').click();
  await expect(page.getByText('Front brake pads (set)')).toBeVisible();
  await expect(page.getByText('R 1 700.00')).toBeVisible();
  await expect(page.getByText('Brake test passed.')).toBeVisible();
});

test('customer submits a booking request and can cancel it', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Book' }).click();
  await expect(page.getByRole('heading', { name: 'Book a service' })).toBeVisible();

  await page.getByRole('button', { name: /Available/ }).first().click();
  await page.getByLabel('Service type').selectOption('Major service');
  await page.getByLabel('Notes for A1').fill('Please check the aircon.');
  await page.getByRole('button', { name: /Request this date/ }).click();

  await expect(page.getByText('Request received, A1 will confirm')).toBeVisible();
  await expect(page.getByText('My bookings')).toBeVisible();

  await page.getByRole('button', { name: 'Cancel booking' }).first().click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(page.getByText('You cancelled this booking.')).toBeVisible();
});

import { expect, test } from '@playwright/test';

test('A1 confirms a pending booking request', async ({ page }) => {
  await page.goto('/#/staff/bookings');
  await expect(page.getByRole('heading', { name: 'Booking requests' })).toBeVisible();

  await page.getByRole('tab', { name: 'Pending' }).click();
  await page.getByRole('button', { name: 'Confirm' }).first().click();

  await expect(page.getByText(/confirmed for/)).toBeVisible();
});

test('A1 changes the capacity of a day', async ({ page }) => {
  await page.goto('/#/staff/bookings');
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await page.getByRole('button', { name: /cars booked/ }).first().click();

  const capacity = page.getByLabel('Capacity for this day');
  await capacity.fill('6');
  await page.getByRole('button', { name: 'Save capacity' }).click();

  await expect(page.getByText(/Capacity for/)).toBeVisible();
});

test('A1 must confirm again when the day is full', async ({ page }) => {
  await page.goto('/#/staff/bookings');
  await page.getByRole('tab', { name: 'Calendar' }).click();

  // Set a day with a pending request to 1 car, then confirm that request.
  await page.getByRole('button', { name: /1 \/ 10 cars booked/ }).click();
  const capacity = page.getByLabel('Capacity for this day');
  await capacity.fill('1');
  await page.getByRole('button', { name: 'Save capacity' }).click();
  await page.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('tab', { name: 'List' }).click();
  await page.getByRole('tab', { name: 'Pending' }).click();
  await page.getByRole('button', { name: 'Confirm' }).first().click();

  await expect(page.getByRole('dialog', { name: 'That day is full' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirm anyway' }).click();
  await expect(page.getByText(/confirmed for/)).toBeVisible();
});

import { test, expect } from '@playwright/test';

test('home page loads with hero CTA', async ({ page }) => {
  await page.goto('/ar');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('a[href*="/register"]').first()).toBeVisible();
});

test('home page shows plans section and FAQ', async ({ page }) => {
  await page.goto('/ar#plans');
  await expect(page.locator('#plans')).toBeAttached();
  await expect(page.locator('#faq')).toBeAttached();
});

test('login page renders form fields', async ({ page }) => {
  await page.goto('/ar/login');
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]').first()).toBeVisible();
});

test('register page renders form fields', async ({ page }) => {
  await page.goto('/ar/register');
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]').first()).toBeVisible();
});

test('admin pages redirect anonymous visitors to login', async ({ page }) => {
  await page.goto('/ar/admin');
  await expect(page).toHaveURL(/\/login/);
});

test('customer dashboard redirects anonymous visitors to login', async ({ page }) => {
  await page.goto('/ar/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('legal pages render', async ({ page }) => {
  await page.goto('/ar/legal/privacy');
  await expect(page.locator('h1')).toBeVisible();
});

test('language switcher changes locale', async ({ page }) => {
  await page.goto('/ar');
  const enButton = page.locator('button', { hasText: 'EN' }).first();
  await enButton.click();
  await expect(page).toHaveURL(/\/en/);
  await expect(page.locator('h1')).toContainText('Managed trading');
});

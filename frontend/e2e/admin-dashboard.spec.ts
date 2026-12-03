import { expect, test, type Page, type APIRequestContext } from '@playwright/test'

const ADMIN = { login: 'e2e_admin', password: 'E2eAdmin123' }
const SUPERUSER = { login: 'e2e_superuser', password: 'E2eSuper123' }
const FREE = { login: 'e2e_free', password: 'E2eFree123' }

async function login(page: Page, credentials: { login: string; password: string }) {
  await page.goto('/login')
  await page.locator('#login').fill(credentials.login)
  await page.locator('#password').fill(credentials.password)
  await page.getByRole('button', { name: 'Tasdiqlash' }).click()
  await expect(page.getByRole('heading', { name: /Salom, / })).toBeVisible()
}

async function apiLogin(request: APIRequestContext, credentials: { login: string; password: string }): Promise<string> {
  const response = await request.post('/api/auth/login/', { data: credentials })
  expect(response.ok()).toBeTruthy()
  const body = (await response.json()) as { access: string }
  return body.access
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

test('regular admin can access dashboard but not administrator management', async ({ page, request }) => {
  await login(page, ADMIN)

  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Umumiy ko‘rinish' })).toBeVisible()
  await expect(page.getByText('Ruxsatlar serverda tekshiriladi. Ruxsatsiz amallar rad etiladi.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Administratorlar' })).toHaveCount(0)

  await page.goto('/admin/admins')
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Administratorlar' })).toHaveCount(0)

  const adminAccess = await apiLogin(request, ADMIN)
  const forbidden = await request.get('/api/admin/admins/', { headers: { Authorization: `Bearer ${adminAccess}` } })
  expect(forbidden.status()).toBe(403)

  const overview = await request.get('/api/admin/overview/', { headers: { Authorization: `Bearer ${adminAccess}` } })
  expect(overview.status()).toBe(200)
})

test('regular user is rejected by backend admin APIs', async ({ request }) => {
  const access = await apiLogin(request, FREE)
  const headers = { Authorization: `Bearer ${access}` }
  for (const path of ['/api/admin/overview/', '/api/admin/users/', '/api/admin/subscriptions/', '/api/admin/questions/', '/api/admin/admins/']) {
    const response = await request.get(path, { headers })
    expect(response.status()).toBe(403)
  }
})

test('superuser can manage administrators and UI never shows passwords', async ({ page, request }) => {
  await login(page, SUPERUSER)
  await page.goto('/admin/admins')

  await expect(page.getByRole('heading', { name: 'Administratorlar' })).toBeVisible()
  await expect(page.getByText('e2e_admin')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('E2eAdmin123')
  await expect(page.getByRole('link', { name: 'Administratorlar' })).toBeVisible()

  const access = await apiLogin(request, SUPERUSER)
  const response = await request.get('/api/admin/admins/', { headers: { Authorization: `Bearer ${access}` } })
  expect(response.status()).toBe(200)
  const body = await response.json()
  for (const row of body.results) {
    expect(row).not.toHaveProperty('password')
  }
})

test('superuser can create subject through Admin UI and clean it up', async ({ page }) => {
  await login(page, SUPERUSER)
  const name = `E2E Admin UI ${Date.now()}`

  await page.goto('/admin/subjects')
  await page.locator('#subject-name').fill(name)
  await page.getByRole('button', { name: 'Yaratish', exact: true }).click()
  await expect(page.getByText('Fan yaratildi.')).toBeVisible()
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible()

  // delete + confirm
  const row = page.locator('tr', { hasText: name })
  await row.getByRole('button', { name: 'O‘chirish' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'O‘chirish', exact: true }).click()
  await expect(page.getByRole('cell', { name, exact: true })).toHaveCount(0)
})

test('admin loading error and empty states are shown', async ({ page }) => {
  await login(page, ADMIN)

  await page.route('**/api/admin/overview/', (route) => route.abort())
  await page.goto('/admin')
  await expect(page.getByText('Umumiy ma’lumotni yuklab bo‘lmadi')).toBeVisible()
  await expect(page.getByText(/Server bilan aloqa o‘rnatilmadi/)).toBeVisible()
  await page.unroute('**/api/admin/overview/')
  await page.getByRole('button', { name: 'Qayta urinish' }).click()
  await expect(page.getByRole('heading', { name: 'Umumiy ko‘rinish' })).toBeVisible()
})

test('admin layout is responsive', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, ADMIN)
  await page.goto('/admin')
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await expect(page.getByRole('navigation', { name: 'Boshqaruv navigatsiyasi' })).toBeVisible()

  await page.goto('/admin/users')
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await expect(page.locator('.table-wrap').first()).toBeVisible()
})

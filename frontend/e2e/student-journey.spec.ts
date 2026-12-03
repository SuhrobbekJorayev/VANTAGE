import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

const FREE = { login: 'e2e_free', password: 'E2eFree123' }
const FRESH = { login: 'e2e_fresh', password: 'E2eFresh123' }
const VIP = { login: 'e2e_vip', password: 'E2eVip123' }

interface ApiTest {
  id: number
  title: string
  subject: { id: number; name: string }
}

interface ApiSubject {
  id: number
  name: string
}

async function login(page: Page, credentials = FREE) {
  await page.goto('/login')
  await page.locator('#login').fill(credentials.login)
  await page.locator('#password').fill(credentials.password)
  await page.getByRole('button', { name: 'Tasdiqlash' }).click()
  await expect(page.getByRole('heading', { name: /Salom, / })).toBeVisible()
}

async function apiLogin(
  request: APIRequestContext,
  credentials = FREE,
): Promise<string> {
  const response = await request.post('/api/auth/login/', { data: credentials })
  expect(response.ok()).toBeTruthy()
  const body = (await response.json()) as { access: string }
  return body.access
}

async function fetchTests(
  request: APIRequestContext,
  access: string,
): Promise<ApiTest[]> {
  const response = await request.get('/api/tests/', {
    headers: { Authorization: `Bearer ${access}` },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()) as ApiTest[]
}

async function fetchSubjects(
  request: APIRequestContext,
  access: string,
): Promise<ApiSubject[]> {
  const response = await request.get('/api/subjects/', {
    headers: { Authorization: `Bearer ${access}` },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()) as ApiSubject[]
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test('invalid credentials show the generic login error', async ({ page }) => {
  await page.goto('/login')
  await page.locator('#login').fill(FREE.login)
  await page.locator('#password').fill('not-the-right-password')
  await page.getByRole('button', { name: 'Tasdiqlash' }).click()

  await expect(page.getByRole('alert')).toContainText(
    'Login yoki parol noto‘g‘ri.',
  )
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.locator('#password')).toHaveValue('')
})

test('free student completes the demo journey and explanations appear only after submission', async ({
  page,
}) => {
  await login(page)

  await expect(page.getByText('Free tarif', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /O‘quvchilar uchun testlar/ }),
  ).toHaveCount(0)

  const demoCard = page.getByRole('link', { name: /Demo testlar/ })
  await expect(demoCard).toBeVisible()
  await demoCard.click()

  await expect(page).toHaveURL(/\/catalog\/demo$/)
  await expect(
    page.getByRole('heading', { name: 'Fanlardan birini tanlang' }),
  ).toBeVisible()

  await page.getByRole('link', { name: /E2E Matematika/ }).click()
  await expect(
    page.getByRole('heading', { name: 'E2E Matematika', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('E2E Demo Test')).toBeVisible()
  await expect(page.getByText('E2E VIP Test')).toHaveCount(0)

  await page.getByRole('link', { name: /E2E Demo Test/ }).click()
  await expect(
    page.getByRole('heading', { name: 'E2E Demo Test', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Test qoidalari')).toBeVisible()

  await page.getByRole('button', { name: /Testni boshlash/ }).click()
  await expect(page).toHaveURL(/\/attempts\/\d+$/)
  await expect(page.getByText('2 + 2 = ?', { exact: true })).toBeVisible()

  // No answers or explanations are exposed before submission.
  await expect(page.locator('.explanation')).toHaveCount(0)
  await expect(page.getByText('To‘g‘ri javob')).toHaveCount(0)

  await page.locator('.option').filter({ hasText: /^4$/ }).click()
  await page.locator('.option').filter({ hasText: /^27$/ }).click()

  await expect(
    page.locator('.option').filter({ hasText: /^4$/ }).locator('input'),
  ).toBeChecked()

  await page.getByRole('button', { name: /Tugatish/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('1 ta')
  await expect(dialog).toContainText('javobsiz qoldi')

  await page.getByRole('button', { name: 'Ha, tugatish' }).click()
  await expect(page).toHaveURL(/\/results\/\d+$/)

  await expect(page.locator('.score-value')).toHaveText('67%')
  await expect(page.getByText('2 to‘g‘ri', { exact: true })).toBeVisible()
  await expect(page.getByText('0 noto‘g‘ri', { exact: true })).toBeVisible()
  await expect(page.getByText('1 javobsiz', { exact: true })).toBeVisible()
  await expect(page.locator('.explanation').first()).toContainText('2 + 2 = 4.')

  // History reflects the completed attempt and can reopen it.
  await page.locator('.main-nav').getByRole('link', { name: 'Tarix' }).click()
  await expect(
    page.getByRole('heading', { name: 'Urinishlar tarixi' }),
  ).toBeVisible()
  await expect(page.getByText('E2E Demo Test').first()).toBeVisible()
  await expect(page.locator('.score-chip').first()).toContainText('67%')
  await page.getByRole('link', { name: 'Natija' }).first().click()
  await expect(page.locator('.score-value')).toHaveText('67%')

  // Subscription page shows the Free plan and its comparison.
  await page.locator('.main-nav').getByRole('link', { name: 'Tarif' }).click()
  await expect(
    page.getByRole('heading', { name: 'Sizning tarifingiz' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Free', exact: true }).first()).toBeVisible()
  await expect(page.getByText('Demo testlar').first()).toBeVisible()
  await expect(page.getByText('Tariflarni taqqoslash')).toBeVisible()
})

test('duplicate submission is blocked and reported clearly', async ({
  page,
  request,
}) => {
  const access = await apiLogin(request)
  const tests = await fetchTests(request, access)
  const demoTest = tests.find((item) => item.title === 'E2E Demo Test')
  expect(demoTest).toBeTruthy()

  const startResponse = await request.post('/api/attempts/', {
    headers: { Authorization: `Bearer ${access}` },
    data: { test: demoTest!.id },
  })
  expect(startResponse.ok()).toBeTruthy()
  const attempt = (await startResponse.json()) as { id: number }

  await login(page)
  await page.goto(`/attempts/${attempt.id}`)
  await expect(page.getByText('2 + 2 = ?', { exact: true })).toBeVisible()

  // Complete the same attempt through the API, as a second tab would.
  const behindTheScenes = await request.post(
    `/api/attempts/${attempt.id}/submit/`,
    {
      headers: { Authorization: `Bearer ${access}` },
      data: { answers: [] },
    },
  )
  expect(behindTheScenes.ok()).toBeTruthy()

  await page.getByRole('button', { name: /Tugatish/ }).click()
  await page.getByRole('button', { name: 'Ha, tugatish' }).click()

  await expect(page.getByRole('alert')).toContainText(
    'allaqachon topshirilgan',
  )
  await expect(
    page.getByRole('link', { name: /Natijani ko‘rish/ }),
  ).toBeVisible()
})

test('session is restored after reload through the refresh token', async ({
  page,
}) => {
  await login(page)

  const storedRefresh = await page.evaluate(() =>
    window.localStorage.getItem('vantage.refreshToken'),
  )
  expect(storedRefresh).toBeTruthy()

  const refreshResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/api/auth/token/refresh/') &&
      response.status() === 200,
  )

  await page.reload()
  await refreshResponse
  await expect(
    page.getByRole('heading', { name: /Salom, E2E Free/ }),
  ).toBeVisible()
})

test('free users cannot open VIP tests and empty/404 states are shown', async ({
  page,
  request,
}) => {
  const vipAccess = await apiLogin(request, VIP)
  const vipTests = await fetchTests(request, vipAccess)
  const vipTest = vipTests.find((item) => item.title === 'E2E VIP Test')
  expect(vipTest).toBeTruthy()

  const subjects = await fetchSubjects(request, vipAccess)
  const emptySubject = subjects.find((item) => item.name === 'E2E Bosh fan')
  expect(emptySubject).toBeTruthy()

  await login(page)

  await page.goto(`/catalog/students/tests/${vipTest!.id}`)
  await expect(page.getByText('VIP tarif talab qilinadi')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Tarif haqida' })).toBeVisible()

  await page.goto(`/catalog/demo/subjects/${emptySubject!.id}`)
  await expect(page.getByText('Bu fanda testlar yo‘q')).toBeVisible()
  await expect(
    page.getByText(
      'Bu fanda hozircha demo testlar mavjud emas. Boshqa fanni tanlab ko‘ring.',
    ),
  ).toBeVisible()

  await page.goto(`/catalog/students/subjects/${emptySubject!.id}`)
  await expect(
    page.getByText(
      'Bu fanda demo testlar mavjud emas. VIP tarifida barcha testlar ochiladi.',
    ),
  ).toBeVisible()

  await page.goto('/catalog/demo/tests/999999')
  await expect(page.getByText('Test topilmadi')).toBeVisible()
})

test('VIP users can open student and teacher catalogs', async ({ page }) => {
  await login(page, VIP)

  await expect(page.getByText('VIP tarif', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /O‘quvchilar uchun testlar/ }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: /O‘qituvchilar uchun testlar/ }),
  ).toBeVisible()

  await page.getByRole('link', { name: /O‘quvchilar uchun testlar/ }).click()
  await page.getByRole('link', { name: /E2E Matematika/ }).click()
  await expect(page.getByText('E2E Demo Test')).toBeVisible()
  await expect(page.getByText('E2E VIP Test')).toBeVisible()

  await page.getByRole('link', { name: /E2E VIP Test/ }).click()
  await page.getByRole('button', { name: /Testni boshlash/ }).click()
  await expect(page.getByText('5 * 6 = ?', { exact: true })).toBeVisible()
  await page.locator('.option').filter({ hasText: /^30$/ }).click()
  await page.locator('.option').filter({ hasText: /^3$/ }).click()
  await page.getByRole('button', { name: /Tugatish/ }).click()
  await expect(page).toHaveURL(/\/results\/\d+$/)
  await expect(page.locator('.score-value')).toHaveText('100%')
  await expect(page.getByText('2 to‘g‘ri', { exact: true })).toBeVisible()

  await page.locator('.main-nav').getByRole('link', { name: 'Bosh sahifa' }).click()
  await page.getByRole('link', { name: /O‘qituvchilar uchun testlar/ }).click()
  await page.getByRole('link', { name: /E2E Matematika/ }).click()
  await expect(page.getByText('E2E Teacher Test')).toBeVisible()
  await page.getByRole('link', { name: /E2E Teacher Test/ }).click()
  await page.getByRole('button', { name: /Testni boshlash/ }).click()
  await page.locator('.option').filter({ hasText: /^8$/ }).click()
  await page.getByRole('button', { name: /Tugatish/ }).click()
  await expect(page.locator('.score-value')).toHaveText('100%')

  await page.locator('.main-nav').getByRole('link', { name: 'Tarif' }).click()
  await expect(page.getByRole('heading', { name: 'VIP', exact: true }).first()).toBeVisible()
  await expect(page.getByText(/kun qoldi/)).toBeVisible()
})

test('mobile and tablet layouts stay fluid and the menu works', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)

  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await expect(page.locator('.menu-toggle')).toBeVisible()
  await page.locator('.menu-toggle').click()
  await expect(page.locator('#mobile-navigation')).toBeVisible()
  await page
    .locator('#mobile-navigation')
    .getByRole('link', { name: 'Tarix' })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Urinishlar tarixi' }),
  ).toBeVisible()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)

  await page.goto('/catalog/demo')
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await page.getByRole('link', { name: /E2E Matematika/ }).click()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await page.getByRole('link', { name: /E2E Demo Test/ }).click()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: /Testni boshlash/ }).click()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await expect(page.locator('.sticky-actions')).toBeVisible()

  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/')
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
})

test('a failed catalog request shows an error state and retry recovers', async ({
  page,
}) => {
  await login(page)

  await page.route('**/api/subjects/', (route) => route.abort())
  await page.goto('/catalog/demo')

  await expect(page.getByText('Xatolik yuz berdi')).toBeVisible()
  await expect(page.getByText(/Server bilan aloqa o‘rnatilmadi/)).toBeVisible()

  await page.unroute('**/api/subjects/')
  await page.getByRole('button', { name: 'Qayta urinish' }).click()
  await expect(page.getByRole('link', { name: /E2E Matematika/ })).toBeVisible()
})

test('catalog exposes a loading state before data arrives', async ({ page }) => {
  await login(page)

  await page.route('**/api/subjects/', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800))
    await route.continue()
  })

  await page.goto('/catalog/demo')
  await expect(page.getByText('Fanlar yuklanmoqda…')).toBeVisible()
  await expect(page.getByRole('link', { name: /E2E Matematika/ })).toBeVisible()

  await page.unroute('**/api/subjects/')
})

test('logout clears the stored session', async ({ page }) => {
  await login(page)

  await page.getByRole('button', { name: 'Hisobdan chiqish' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Xush kelibsiz!' })).toBeVisible()

  expect(
    await page.evaluate(() => window.localStorage.getItem('vantage.refreshToken')),
  ).toBeNull()

  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
})

test('a brand new account sees clear empty states', async ({ page }) => {
  await login(page, FRESH)

  await expect(page.getByText('Hali urinishlaringiz yo‘q')).toBeVisible()
  await expect(page.getByText('0', { exact: true }).first()).toBeVisible()

  await page.locator('.main-nav').getByRole('link', { name: 'Tarix' }).click()
  await expect(
    page.getByRole('heading', { name: 'Urinishlar tarixi' }),
  ).toBeVisible()
  await expect(page.getByText('Hali urinishlaringiz yo‘q')).toBeVisible()
})

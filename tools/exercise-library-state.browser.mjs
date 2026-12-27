import assert from "node:assert/strict"
import { before, after, test } from "node:test"
import { createRequire } from "node:module"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const require = createRequire(import.meta.url)
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE || "@playwright/test")
const { encode } = require("next-auth/jwt")
const base = "http://localhost:3100", screenshots = path.resolve("docs/.exercise-validation/screenshots-state-regression")
let browser
before(async () => { browser = await chromium.launch(); await mkdir(screenshots, { recursive: true }) })
after(async () => { await browser?.close() })

async function run(width, scenario) {
  const context = await browser.newContext({ viewport: { width, height: 1000 } })
  const jwt = await encode({ secret: "exercise-browser-validation-only-not-production", token: {
    id: "11111111-1111-4111-8111-111111111111", tenantId: "22222222-2222-4222-8222-222222222222", role: "Owner",
    name: "Teste API indisponivel", accessToken: "isolated-test-no-api", accessTokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
  } })
  await context.addCookies([{ name: "next-auth.session-token", value: jwt, url: base, httpOnly: true, sameSite: "Lax" }])
  const page = await context.newPage(), errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  try { await scenario(page, context); assert.deepEqual(errors, []) }
  finally { await context.close() }
}

for (const width of [390, 768, 1440]) {
  test(`API actually offline shows load error and retry at ${width}px`, () => run(width, async (page) => {
    let calls = 0
    page.on("request", (request) => { if (new URL(request.url()).pathname === "/api/exercises") calls++ })
    await page.goto(`${base}/dashboard/exercises`)
    const alert = page.locator("#exercises-list").getByRole("alert")
    await expect(alert).toContainText("Não foi possível carregar os exercícios")
    await expect(page.getByText("Contagem indisponível", { exact: true })).toBeVisible()
    await expect(page.locator("#exercises-list [data-slot=skeleton]")).toHaveCount(0)
    await expect(page.getByRole("article")).toHaveCount(0)
    const textColor = await page.getByRole("combobox", { name: "Filtrar por origem" }).evaluate((element) => getComputedStyle(element).color)
    await expect(page.getByRole("searchbox", { name: "Buscar exercício por nome" })).toHaveCSS("color", textColor)
    assert.equal(calls, 1)
    await page.screenshot({ path: path.join(screenshots, `api-offline-${width}.png`), fullPage: true })
    await alert.getByRole("button", { name: "Tentar novamente", exact: true }).click()
    await expect(alert).toBeVisible()
    await expect.poll(() => calls).toBe(2)
  }))
  test(`missing session context does not stay pending at ${width}px`, () => run(width, async (page) => {
    await page.route("**/api/auth/session", (route) => route.fulfill({ json: {} }))
    let queries = 0
    page.on("request", (request) => { if (new URL(request.url()).pathname === "/api/exercises") queries++ })
    await page.goto(`${base}/dashboard/exercises`)
    const alert = page.locator("#exercises-list").getByRole("alert")
    await expect(alert).toContainText("Não foi possível validar sua sessão e a academia atual")
    await expect(alert.getByRole("button", { name: "Recarregar página", exact: true })).toBeVisible()
    await expect(alert.getByRole("link", { name: "Entrar novamente", exact: true })).toHaveAttribute("href", "/login")
    await expect(page.locator("#exercises-list [data-slot=skeleton]")).toHaveCount(0)
    assert.equal(queries, 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.screenshot({ path: path.join(screenshots, `context-unavailable-${width}.png`), fullPage: true })
  }))
}
test("browser offline pauses the query visibly instead of showing skeletons forever", () => run(1440, async (page, context) => {
  await page.goto(`${base}/dashboard/exercises`)
  await expect(page.locator("#exercises-list").getByRole("alert")).toContainText("Não foi possível carregar os exercícios")
  await context.setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event("offline")))
  await page.getByRole("button", { name: "Tentar novamente", exact: true }).click()
  await expect(page.locator("#exercises-list").getByRole("alert")).toContainText("Sem conexão com a internet")
  await expect(page.locator("#exercises-list [data-slot=skeleton]")).toHaveCount(0)
}))

test("a request that never answers leaves loading after the client timeout", () => run(1440, async (page) => {
  let release
  const hold = new Promise((resolve) => { release = resolve })
  await page.route("**/api/exercises?*", async (route) => { await hold; await route.abort().catch(() => undefined) })
  try {
    await page.goto(`${base}/dashboard/exercises`)
    await expect(page.locator("#exercises-list")).toHaveAttribute("aria-busy", "true")
    await expect(page.locator("#exercises-list").getByRole("alert")).toContainText("Não foi possível carregar os exercícios", { timeout: 25_000 })
    await expect(page.locator("#exercises-list [data-slot=skeleton]")).toHaveCount(0)
  } finally { release() }
}))

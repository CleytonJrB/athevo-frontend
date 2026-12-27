import assert from "node:assert/strict"
import { before, after, test } from "node:test"
import { createRequire } from "node:module"
import { readFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

const require = createRequire(import.meta.url)
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE || "@playwright/test")
const { encode } = require("next-auth/jwt")
const fixture = JSON.parse(await readFile(path.join(tmpdir(), "athevo-exercise-browser-fixture.json"), "utf8"))
const base = "http://localhost:3100"
const screenshots = path.resolve("docs/.exercise-validation/screenshots-stage5")
let browser, video
before(async () => {
  browser = await chromium.launch()
  await mkdir(screenshots, { recursive: true })
  const page = await browser.newPage()
  video = Buffer.from(await page.evaluate(async () => {
    const canvas = document.createElement("canvas"); canvas.width = 160; canvas.height = 90
    const ctx = canvas.getContext("2d"); ctx.fillStyle = "#32c872"; ctx.fillRect(0, 0, 160, 90)
    const stream = canvas.captureStream(10), chunks = []
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" })
    recorder.ondataavailable = (event) => chunks.push(event.data)
    const stopped = new Promise((resolve) => { recorder.onstop = resolve })
    recorder.start(); await new Promise((resolve) => setTimeout(resolve, 250)); recorder.stop(); await stopped
    stream.getTracks().forEach((track) => track.stop())
    return [...new Uint8Array(await new Blob(chunks).arrayBuffer())]
  }))
  await page.close()
})
after(async () => { await browser?.close() })

async function withPage(role, run, width = 1440) {
  const actor = fixture.actors.find((item) => item.role === role)
  const context = await browser.newContext({ viewport: { width, height: 1000 } })
  const jwt = await encode({ secret: "exercise-browser-validation-only-not-production", token: {
    id: actor.userId, tenantId: actor.tenantId, tenantName: `Academia ${role}`, role,
    name: "Teste de exercicios", accessToken: actor.accessToken, accessTokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
  } })
  await context.addCookies([{ name: "next-auth.session-token", value: jwt, url: base, httpOnly: true, sameSite: "Lax" }])
  const page = await context.newPage(), errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  try { await run(page, actor, context); assert.deepEqual(errors, []) }
  catch (error) { await page.screenshot({ path: path.join(screenshots, `failure-${role}-${Date.now()}.png`), fullPage: true }); throw error }
  finally { await context.close() }
}
async function api(actor, route = "", body, method) {
  return fetch(`http://localhost:5195/api/exercises${route}`, {
    method: method || (body ? "POST" : "GET"), headers: { Authorization: `Bearer ${actor.accessToken}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
}
async function ownCard(page, actor) {
  await page.goto(`${base}/dashboard/exercises?scope=custom&search=Exercicio`)
  await page.getByRole("article").filter({ has: page.getByRole("heading", { name: `Exercicio ${actor.role}`, exact: true }) }).getByRole("button", { name: "Ver exercício" }).click()
  return page.getByRole("dialog", { name: `Exercicio ${actor.role}`, exact: true })
}

for (const role of ["Owner", "Administrator", "Manager", "Instructor", "Receptionist", "Student"]) {
  test(`real detail capabilities: ${role}`, () => withPage(role, async (page, actor) => {
    const sheet = await ownCard(page, actor)
    await expect(sheet.getByRole("heading", { name: "Músculos principais", exact: true })).toBeVisible()
    await expect(sheet.getByRole("heading", { name: "Músculos secundários", exact: true })).toBeVisible()
    await expect(sheet.getByRole("heading", { name: "Equipamentos", exact: true })).toBeVisible()
    await expect(sheet.getByText("Nenhuma mídia disponível.", { exact: true })).toBeVisible()
    await expect(sheet.getByRole("link", { name: "Editar exercício", exact: true })).toHaveCount(["Receptionist", "Student"].includes(role) ? 0 : 1)
    await expect(sheet.getByRole("button", { name: "Excluir exercício", exact: true })).toHaveCount(["Owner", "Administrator", "Manager"].includes(role) ? 1 : 0)
  }))
}

test("edit action preserves the library search and scope", () => withPage("Instructor", async (page, actor) => {
  const sheet = await ownCard(page, actor)
  await sheet.getByRole("link", { name: "Editar exercício", exact: true }).click()
  await expect(page).toHaveURL(`${base}/dashboard/exercises/${actor.ownId}/edit?search=Exercicio&scope=custom`)
  await expect(page.getByLabel("Nome do exercício")).toHaveValue("Exercicio Instructor")
}))

test("library reference filters are lazy, use real queries and survive edit navigation", () => withPage("Owner", async (page) => {
  let references = 0
  page.on("request", (request) => { if (request.url().includes("/api/exercises/references/")) references++ })
  await page.goto(`${base}/dashboard/exercises?scope=custom`)
  await expect(page.getByRole("article")).toHaveCount(2)
  assert.equal(references, 0)
  for (const [label, queryName, id] of [["categoria", "categoryId", fixture.categories[24]], ["músculo", "muscleId", fixture.muscles[24]], ["equipamento", "equipmentId", fixture.equipment[24]]]) {
    await page.getByLabel(`Filtrar por ${label}`, { exact: true }).click()
    await page.getByRole("searchbox", { name: `Pesquisar ${label}`, exact: true }).fill("25")
    const result = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/exercises" && new URL(response.url()).searchParams.get(queryName) === id)
    await page.getByRole("option", { name: "Referencia 25", exact: true }).click()
    assert.equal((await result).status(), 200)
  }
  await expect(page.getByRole("article")).toHaveCount(1)
  await expect(page.getByText("1 exercício encontrado", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Ver exercício", exact: true }).click()
  const sheet = page.getByRole("dialog", { name: "Exercicio Owner", exact: true })
  const href = await sheet.getByRole("link", { name: "Editar exercício", exact: true }).getAttribute("href")
  assert.equal(new URL(href, base).searchParams.get("categoryId"), fixture.categories[24])
  assert.equal(new URL(href, base).searchParams.get("muscleId"), fixture.muscles[24])
  assert.equal(new URL(href, base).searchParams.get("equipmentId"), fixture.equipment[24])
  await sheet.getByRole("link", { name: "Editar exercício", exact: true }).click()
  await page.getByRole("button", { name: "Cancelar", exact: true }).click()
  await expect(page.getByRole("article")).toHaveCount(1)
  await page.getByRole("region", { name: "Filtros de exercícios", exact: true }).getByRole("button", { name: "Limpar filtros", exact: true }).click()
  await expect(page).toHaveURL(`${base}/dashboard/exercises`)
  await expect(page.getByRole("article")).toHaveCount(2)
}))

test("real delete conflict retains the resource until explicit reload", () => withPage("Owner", async (page, actor) => {
  const sheet = await ownCard(page, actor)
  const latest = await (await api(actor, `/${actor.ownId}/edit`)).json()
  const response = await api(actor, `/${actor.ownId}`, { name: latest.name, description: "Alterado por outro editor", categoryId: latest.category.id,
    muscles: latest.muscles.map((item) => ({ muscleId: item.id, role: item.role === 1 ? "Primary" : "Secondary" })), equipmentIds: latest.equipment.map((item) => item.id), expectedExerciseVersion: latest.exerciseVersion }, "PUT")
  assert.equal(response.status, 200)
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar exclusão", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("Este exercício foi alterado")
  await expect(page.getByRole("button", { name: "Confirmar exclusão", exact: true })).toHaveCount(0)
  assert.equal((await api(actor, `/${actor.ownId}`)).status, 200)
  await page.getByRole("button", { name: "Recarregar detalhes", exact: true }).click()
  await expect(sheet.getByText("Alterado por outro editor", { exact: true })).toBeVisible()
}))

for (const role of ["Owner", "Administrator", "Manager"]) {
  test(`real DELETE persists soft removal and version contract: ${role}`, () => withPage(role, async (_page, actor, context) => {
    const created = await api(actor, "", { name: `Excluir ${role}`, description: "" }); assert.equal(created.status, 201)
    const item = await created.json()
    assert.equal((await context.request.delete(`${base}/api/exercises/${item.id}`)).status(), 400)
    const deleted = await context.request.delete(`${base}/api/exercises/${item.id}?expectedExerciseVersion=${item.exerciseVersion}`)
    assert.equal(deleted.status(), 204)
    assert.equal(await deleted.text(), "")
    assert.equal((await api(actor, `/${item.id}`)).status, 404)
    assert.equal((await context.request.delete(`${base}/api/exercises/${item.id}?expectedExerciseVersion=${item.exerciseVersion}`)).status(), 404)
  }))
}
for (const role of ["Instructor", "Receptionist", "Student"]) {
  test(`DELETE remains forbidden: ${role}`, () => withPage(role, async (_page, actor, context) => {
    assert.equal((await context.request.delete(`${base}/api/exercises/${actor.ownId}?expectedExerciseVersion=1`)).status(), 403)
    assert.equal((await api(actor, `/${actor.ownId}`)).status, 200)
  }))
}
test("DELETE blocks foreign tenant, global and cross-origin", () => withPage("Owner", async (_page, actor, context) => {
  const foreign = fixture.actors.find((item) => item.role === "Student").ownId
  for (const id of [foreign, fixture.globalId]) assert.equal((await context.request.delete(`${base}/api/exercises/${id}?expectedExerciseVersion=1`)).status(), 404)
  assert.equal((await context.request.delete(`${base}/api/exercises/${actor.ownId}?expectedExerciseVersion=1`, { headers: { Origin: "https://other.invalid" } })).status(), 403)
}))

const credit = (title) => ({ title, author: "Autor de teste", license: "CC-BY 4", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", objectUrl: "https://wger.de/exercise/1/view", authorUrl: "https://wger.de/author/1", derivativeSourceUrl: "https://wger.de/original", attribution: "Crédito individual", isModified: true, modificationNotice: "Tradução revisada" })
function mediaDetail() {
  const media = [1, 2, 3].map((type) => ({ id: `media-${type}`, type, url: `https://wger.de/media/test-${type}`, thumbnailUrl: type === 3 ? null : "https://wger.de/media/thumbnail", isPrimary: type === 1, attribution: credit(`Crédito mídia ${type}`) }))
  return { id: fixture.globalId, name: "Agachamento do catálogo", isGlobal: true, isCustom: false, canEdit: false, canDelete: false, exerciseVersion: null,
    category: { id: "category", name: "Pernas" }, equipment: [{ id: "equipment", name: "Halteres" }], muscles: [{ id: "primary", name: "Quadríceps", role: 1 }, { id: "secondary", name: "Glúteos", role: 2 }],
    description: "Mantenha o tronco estável.\nOriente o movimento com controle.", source: "wger", sourceAttribution: "Fonte registrada", attribution: credit("Crédito do exercício"),
    translations: [{ languageCode: "pt-BR", name: "Agachamento do catálogo", description: "Texto traduzido", attribution: credit("Crédito da tradução") }], media }
}
async function mockMedia(page, broken = false, empty = false) {
  const detail = mediaDetail(), requests = []
  if (empty) detail.media = []
  await page.route("https://wger.de/media/**", async (route) => {
    requests.push(route.request().url())
    if (broken) return route.abort()
    if (route.request().url().endsWith("test-3")) return route.fulfill({ contentType: "video/webm", body: video })
    if (route.request().url().endsWith("test-2")) return route.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64") })
    return route.fulfill({ contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j0XkAAAAASUVORK5CYII=", "base64") })
  })
  await page.route("**/api/exercises?*", (route) => route.fulfill({ json: { canCreate: true, items: [{ ...detail, primaryMuscles: detail.muscles.filter((item) => item.role === 1), primaryMedia: detail.media[0] ?? null }], page: 1, pageSize: 10, totalCount: 1 } }))
  await page.route(`**/api/exercises/${fixture.globalId}?*`, (route) => route.fulfill({ json: detail }))
  return { detail, requests }
}

for (const width of [390, 768, 1440]) {
  test(`media gallery, credit, zoom and layout ${width}px`, () => withPage("Owner", async (page) => {
    const { requests } = await mockMedia(page)
    await page.goto(`${base}/dashboard/exercises`)
    await expect(page.getByText("Crédito mídia 1", { exact: true })).toBeVisible()
    await page.screenshot({ path: path.join(screenshots, `library-${width}.png`), fullPage: true })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.getByRole("article").locator("img").evaluate((image) => Math.round(image.parentElement.getBoundingClientRect().width)), 64)
    assert.equal(requests.some((url) => url.endsWith("test-3")), false)
    await page.getByRole("button", { name: "Ver exercício" }).click()
    const sheet = page.getByRole("dialog", { name: "Agachamento do catálogo", exact: true })
    await expect(sheet.getByRole("link", { name: "Editar exercício", exact: true })).toHaveCount(0)
    await expect(sheet.getByRole("button", { name: "Excluir exercício", exact: true })).toHaveCount(0)
    await expect(sheet.getByText("Quadríceps", { exact: true })).toBeVisible()
    await expect(sheet.getByText("Glúteos", { exact: true })).toBeVisible()
    await expect(sheet.getByRole("img")).toBeVisible()
    assert.equal(Math.round((await sheet.boundingBox()).width), width < 640 ? width : 672)
    await expect.poll(() => sheet.getByRole("img").evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
    await sheet.screenshot({ path: path.join(screenshots, `detail-${width}.png`) })
    assert.equal(await sheet.evaluate((element) => element.scrollWidth <= element.clientWidth), true)
    await sheet.getByRole("button", { name: "Ampliar", exact: true }).click()
    const zoom = page.getByRole("dialog", { name: "Agachamento do catálogo · Imagem", exact: true })
    await expect(zoom.getByRole("img")).toBeVisible()
    await page.keyboard.press("Escape")
    await sheet.getByRole("button", { name: "Próxima mídia", exact: true }).click()
    await expect(sheet.getByText("Crédito mídia 2", { exact: true })).toBeVisible()
    await sheet.getByRole("button", { name: "Próxima mídia", exact: true }).click()
    const player = sheet.locator("video")
    await expect(player).toHaveAttribute("preload", "none")
    assert.equal(await player.evaluate((element) => element.paused && !element.autoplay), true)
    await player.evaluate((element) => element.play())
    await expect.poll(() => player.evaluate((element) => element.readyState)).toBeGreaterThanOrEqual(2)
    await expect(sheet.getByText("Crédito mídia 3", { exact: true })).toBeVisible()
    await expect(sheet.getByText("Crédito do exercício", { exact: true })).toBeVisible()
    await expect(sheet.getByText("Crédito da tradução", { exact: true })).toBeVisible()
    await expect(sheet.getByRole("link", { name: "Fontes e licenças", exact: true })).toHaveAttribute("href", "/fontes-e-licencas")
  }, width))
}
test("failed image and video keep credits and expose retry", () => withPage("Owner", async (page) => {
  await mockMedia(page, true); await page.goto(`${base}/dashboard/exercises`)
  await page.getByRole("button", { name: "Ver exercício" }).click()
  const sheet = page.getByRole("dialog", { name: "Agachamento do catálogo", exact: true })
  await expect(sheet.getByText("Mídia indisponível.", { exact: true })).toBeVisible()
  await expect(sheet.getByRole("button", { name: "Tentar novamente", exact: true })).toBeVisible()
  await expect(sheet.getByText("Crédito mídia 1", { exact: true })).toBeVisible()
  await sheet.getByRole("button", { name: "Próxima mídia", exact: true }).click()
  await sheet.getByRole("button", { name: "Próxima mídia", exact: true }).click()
  await sheet.locator("video").evaluate((element) => element.load())
  await expect(sheet.getByText("Mídia indisponível.", { exact: true })).toBeVisible()
}))

for (const width of [390, 768, 1440]) {
  for (const state of ["no-media", "media-error"]) {
    test(`library and detail ${state} ${width}px`, () => withPage("Owner", async (page) => {
      await mockMedia(page, state === "media-error", state === "no-media")
      await page.goto(`${base}/dashboard/exercises`)
      const card = page.getByRole("article")
      await expect(card.getByRole("heading", { name: "Agachamento do catálogo", exact: true })).toBeVisible()
      await expect(card.locator("img")).toHaveCount(0)
      await page.screenshot({ path: path.join(screenshots, `library-${state}-${width}.png`), fullPage: true })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await card.getByRole("button", { name: "Ver exercício", exact: true }).click()
      const sheet = page.getByRole("dialog", { name: "Agachamento do catálogo", exact: true })
      await expect(sheet.getByText(state === "no-media" ? "Nenhuma mídia disponível." : "Mídia indisponível.", { exact: true })).toBeVisible()
      await expect(sheet.getByRole("button", { name: "Tentar novamente", exact: true })).toHaveCount(state === "no-media" ? 0 : 1)
      if (state === "media-error") await expect(sheet.getByText("Crédito mídia 1", { exact: true })).toBeVisible()
      assert.equal(await sheet.evaluate((element) => element.scrollWidth <= element.clientWidth), true)
      await sheet.screenshot({ path: path.join(screenshots, `detail-${state}-${width}.png`) })
    }, width))
  }
}

test("uncertain deletion is not retried automatically", () => withPage("Owner", async (page, actor) => {
  const sheet = await ownCard(page, actor); let calls = 0
  await page.route(`**/api/exercises/${actor.ownId}?*`, (route) => {
    if (route.request().method() === "DELETE") { calls++; return route.abort() }
    return route.continue()
  })
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar exclusão", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("Não foi possível confirmar a exclusão")
  assert.equal(calls, 1)
  await expect(page.getByRole("button", { name: "Confirmar exclusão", exact: true })).toHaveCount(0)
  assert.equal((await api(actor, `/${actor.ownId}`)).status, 200)
}))

test("permission revoked on delete is shown without closing the resource", () => withPage("Manager", async (page, actor) => {
  const sheet = await ownCard(page, actor)
  await page.route(`**/api/exercises/${actor.ownId}?*`, (route) => route.request().method() === "DELETE"
    ? route.fulfill({ status: 403, json: { status: 403, title: "Acesso negado" } }) : route.continue())
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar exclusão", exact: true }).click()
  await expect(page.getByRole("alert")).toContainText("Seu acesso a esta operação está indisponível")
  assert.equal((await api(actor, `/${actor.ownId}`)).status, 200)
}))

test("last item on page two returns to the previous page with filters preserved", () => withPage("Owner", async (page, actor) => {
  for (let i = 0; i < 11; i++) assert.equal((await api(actor, "", { name: `PaginaValidada ${String(i).padStart(2, "0")}`, description: "" })).status, 201)
  await page.goto(`${base}/dashboard/exercises?page=2&search=PaginaValidada&scope=custom`)
  await page.getByRole("button", { name: "Ver exercício", exact: true }).click()
  const sheet = page.getByRole("dialog", { name: "PaginaValidada 10", exact: true })
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar exclusão", exact: true }).click()
  await expect(page).toHaveURL(`${base}/dashboard/exercises?search=PaginaValidada&scope=custom`)
  await expect(page.getByRole("article")).toHaveCount(10)
  await expect(page.getByRole("dialog", { name: "PaginaValidada 10", exact: true })).toHaveCount(0)
}))

test("UI delete confirms, shows busy, prevents double submit, closes and refreshes", () => withPage("Owner", async (page, actor) => {
  const sheet = await ownCard(page, actor); let calls = 0
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Cancelar", exact: true }).click()
  assert.equal((await api(actor, `/${actor.ownId}`)).status, 200)
  await page.route(`**/api/exercises/${actor.ownId}?*`, async (route) => {
    if (route.request().method() === "DELETE") { calls++; await new Promise((resolve) => setTimeout(resolve, 400)) }
    await route.continue()
  })
  await sheet.getByRole("button", { name: "Excluir exercício", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar exclusão", exact: true }).evaluate((button) => { button.click(); button.click() })
  await expect(page.getByRole("button", { name: "Excluindo...", exact: true })).toBeDisabled()
  await expect(page.getByRole("dialog", { name: "Exercicio Owner", exact: true })).toHaveCount(0)
  await expect(page.getByRole("dialog", { name: "Excluir exercício da academia?", exact: true })).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Exercicio Owner", exact: true })).toHaveCount(0)
  assert.equal(calls, 1)
  assert.equal((await api(actor, `/${actor.ownId}`)).status, 404)
}))

for (const width of [390, 768, 1440]) {
  for (const state of ["loading", "empty", "filtered", "error", "denied"]) {
    test(`library state ${state} ${width}px`, () => withPage("Student", async (page) => {
      let release, fail = state === "error"
      const hold = new Promise((resolve) => { release = resolve })
      await page.route("**/api/exercises?*", async (route) => {
        if (state === "loading") await hold
        if (fail || state === "denied") return route.fulfill({ status: state === "denied" ? 403 : 500, json: { title: "Consulta indisponível" } })
        return route.fulfill({ json: { canCreate: false, items: [], page: 1, pageSize: 10, totalCount: 0 } })
      })
      try {
        await page.goto(`${base}/dashboard/exercises${state === "filtered" ? "?search=SemResultado" : ""}`)
        if (state === "loading") {
          await expect(page.getByText("Carregando exercícios...", { exact: true })).toBeAttached()
          await expect(page.locator("#exercises-list [data-slot=skeleton]")).toHaveCount(36)
          await expect(page.getByText("0 exercícios encontrados", { exact: true })).toHaveCount(0)
        } else if (state === "error" || state === "denied") {
          await expect(page.locator("#exercises-list").getByRole("alert")).toContainText(state === "denied" ? "Acesso indisponível" : "Não foi possível carregar os exercícios")
          await expect(page.getByText("Contagem indisponível", { exact: true })).toBeVisible()
          await expect(page.getByRole("button", { name: "Tentar novamente", exact: true })).toHaveCount(state === "denied" ? 0 : 1)
        } else await expect(page.getByRole("heading", { name: state === "filtered" ? "Nenhum resultado para os filtros aplicados" : "Nenhum exercício cadastrado", exact: true })).toBeVisible()
        await expect(page.getByRole("article")).toHaveCount(0)
        await expect(page.getByRole("link", { name: "Novo Exercício", exact: true })).toHaveCount(0)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
        await page.screenshot({ path: path.join(screenshots, `library-state-${state}-${width}.png`), fullPage: true })
        if (state === "loading") {
          release()
          await expect(page.getByRole("heading", { name: "Nenhum exercício cadastrado", exact: true })).toBeVisible()
        }
        if (state === "error") {
          fail = false; await page.getByRole("button", { name: "Tentar novamente", exact: true }).click()
          await expect(page.getByRole("heading", { name: "Nenhum exercício cadastrado", exact: true })).toBeVisible()
        }
        if (state === "filtered") {
          await page.getByRole("region", { name: "Filtros de exercícios", exact: true }).getByRole("button", { name: "Limpar filtros", exact: true }).click()
          await expect(page).toHaveURL(`${base}/dashboard/exercises`)
        }
      } finally { release() }
    }, width))
  }
}

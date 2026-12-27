import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { createRequire } from "node:module"
import { readFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

const require = createRequire(import.meta.url)
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE || "@playwright/test")
const { encode } = require("next-auth/jwt")
const fixture = JSON.parse(await readFile(process.env.EXERCISE_FIXTURE || path.join(tmpdir(), "athevo-exercise-browser-fixture.json"), "utf8"))
const base = "http://localhost:3100"
const secret = "exercise-browser-validation-only-not-production"
const screenshots = path.resolve("docs/.exercise-validation/screenshots")
let browser
before(async () => { browser = await chromium.launch(); await mkdir(screenshots, { recursive: true }) })
after(async () => { await browser?.close() })

async function withPage(role, run, viewport = { width: 1440, height: 1000 }) {
  const actor = fixture.actors.find((item) => item.role === role)
  const context = await browser.newContext({ viewport })
  const jwt = await encode({ secret, token: {
    id: actor.userId, tenantId: actor.tenantId, tenantName: `Academia ${role}`, role,
    name: "Teste de exercicios", accessToken: actor.accessToken,
    accessTokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
  } })
  await context.addCookies([{ name: "next-auth.session-token", value: jwt, url: base, httpOnly: true, sameSite: "Lax" }])
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  try { await run(page, actor, context); assert.deepEqual(errors, []) }
  catch (error) { await page.screenshot({ path: path.join(screenshots, `failure-${role}-${Date.now()}.png`), fullPage: true }); throw error }
  finally { await context.close() }
}

async function backend(actor, route, body) {
  const response = await fetch(`http://localhost:5195/api/exercises${route}`, {
    method: body ? "PUT" : "GET", headers: { Authorization: `Bearer ${actor.accessToken}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  assert.equal(response.status, 200)
  return response.json()
}

function inputFromEdit(edit) {
  return { expectedExerciseVersion: edit.exerciseVersion, name: edit.name, description: edit.description,
    categoryId: edit.category?.id ?? null,
    muscles: edit.muscles.map((item) => ({ muscleId: item.id, role: item.role === 1 ? "Primary" : "Secondary" })),
    equipmentIds: edit.equipment.map((item) => item.id) }
}

const phase = process.env.EXERCISE_PHASE || "core"
if (phase === "core") {
  test("create: async pages, stable roles, one submit and real persistence", () => withPage("Owner", async (page) => {
    await page.goto(`${base}/dashboard/exercises?page=3&scope=custom&search=Exercicio`)
    await page.getByRole("link", { name: "Novo Exercício", exact: true }).click()
    await expect(page.getByRole("heading", { name: "Novo exercício", exact: true })).toBeVisible()
    await page.getByRole("button", { name: "Cadastrar exercício", exact: true }).click()
    await expect(page.getByText("Informe um nome entre 2 e 200 caracteres.", { exact: true })).toBeVisible()
    await page.getByLabel("Nome do exercício").fill("Exercicio criado no navegador")
    await page.getByLabel("Descrição e orientações").fill("<b>Orientacao segura</b>")
    await page.getByLabel("Categoria", { exact: true }).click()
    await page.getByRole("searchbox", { name: "Pesquisar categoria" }).fill("25")
    await page.getByRole("option", { name: "Referencia 25", exact: true }).click()
    await page.getByRole("combobox", { name: "Músculos principais", exact: true }).click()
    await expect(page.getByRole("option", { name: "Referencia 01", exact: true })).toBeVisible()
    await page.getByRole("listbox", { name: "Músculos principais", exact: true }).evaluate((element) => {
      element.scrollTop = element.scrollHeight; element.dispatchEvent(new Event("scroll"))
    })
    await page.getByRole("option", { name: "Referencia 25", exact: true }).click()
    await page.getByLabel("Descrição e orientações").click()
    await page.getByRole("combobox", { name: "Músculos secundários", exact: true }).click()
    await page.getByRole("combobox", { name: "Músculos secundários", exact: true }).fill("25")
    await expect(page.getByRole("option", { name: "Referencia 25", exact: true })).toHaveAttribute("aria-disabled", "true")
    await page.getByRole("combobox", { name: "Músculos secundários", exact: true }).fill("01")
    await page.getByRole("option", { name: "Referencia 01", exact: true }).click()
    await page.getByLabel("Descrição e orientações").click()
    await page.getByRole("combobox", { name: "Equipamentos utilizados", exact: true }).fill("25")
    await page.getByRole("option", { name: "Referencia 25", exact: true }).click()
    await page.getByLabel("Descrição e orientações").click()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.screenshot({ path: path.join(screenshots, "new-desktop.png"), fullPage: true })
    let posts = 0
    await page.route("**/api/exercises", async (route) => {
      if (route.request().method() === "POST") { posts++; await new Promise((resolve) => setTimeout(resolve, 350)) }
      await route.continue()
    })
    const saved = page.waitForResponse((response) => response.url() === `${base}/api/exercises` && response.request().method() === "POST")
    await page.getByRole("button", { name: "Cadastrar exercício", exact: true }).evaluate((button) => { button.click(); button.click() })
    const response = await saved
    assert.equal(response.status(), 201)
    const result = await response.json()
    assert.equal(response.headers()["location"], `/api/exercises/${result.id}`)
    assert.equal(result.description, "Orientacao segura")
    assert.equal(result.muscles.length, 2)
    assert.equal(result.equipment.length, 1)
    assert.equal(posts, 1)
    await expect(page).toHaveURL(`${base}/dashboard/exercises?search=Exercicio&scope=custom`)
  }))

  test("edit: off-page rehydration, real save, metadata and return state", () => withPage("Owner", async (page, actor) => {
    let referenceRequests = 0
    page.on("request", (request) => { if (request.url().includes("/api/exercises/references/")) referenceRequests++ })
    const previous = await backend(actor, `/${actor.ownId}/edit`)
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit?page=3&scope=custom&search=Exercicio`)
    await expect(page.getByLabel("Nome do exercício")).toHaveValue("Exercicio Owner")
    await expect(page.getByLabel("Categoria", { exact: true })).toContainText("Referencia 25")
    await expect(page.getByRole("list", { name: "Músculos principais selecionados" })).toContainText("Referencia 25")
    assert.equal(referenceRequests, 0)
    assert.match(await page.title(), /Editar exercício/)
    await expect(page.getByText("404 Erro", { exact: true })).toHaveCount(0)
    await page.getByLabel("Descrição e orientações").fill("Edicao real via navegador")
    const saved = page.waitForResponse((response) => response.request().method() === "PUT")
    await page.getByRole("button", { name: "Salvar alterações", exact: true }).click()
    assert.equal((await saved).status(), 200)
    await expect(page).toHaveURL(`${base}/dashboard/exercises?page=3&search=Exercicio&scope=custom`)
    const updated = await backend(actor, `/${actor.ownId}/edit`)
    assert.equal(updated.description, "Edicao real via navegador")
    assert.notEqual(updated.exerciseVersion, previous.exerciseVersion)
    assert.equal(updated.muscles[0].id, fixture.muscles[24])
  }))

  test("conflict: backend code survives proxy, draft remains and reload requires confirmation", () => withPage("Manager", async (page, actor) => {
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
    await page.getByLabel("Descrição e orientações").fill("Rascunho local")
    const latest = await backend(actor, `/${actor.ownId}/edit`)
    await backend(actor, `/${actor.ownId}`, { ...inputFromEdit(latest), description: "Outro editor" })
    const failed = page.waitForResponse((response) => response.request().method() === "PUT")
    await page.getByRole("button", { name: "Salvar alterações", exact: true }).click()
    const response = await failed
    assert.equal(response.status(), 409)
    const problem = await response.json()
    assert.equal(problem.code, "EXERCISE_VERSION_CONFLICT")
    assert.equal(problem.status, 409)
    assert.equal(problem.instance, `/api/exercises/${actor.ownId}`)
    await expect(page.getByLabel("Descrição e orientações")).toHaveValue("Rascunho local")
    await expect(page.getByRole("button", { name: "Salvar alterações", exact: true })).toBeDisabled()
    page.once("dialog", (dialog) => dialog.dismiss())
    await page.getByRole("button", { name: "Recarregar dados" }).click()
    await expect(page.getByLabel("Descrição e orientações")).toHaveValue("Rascunho local")
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Recarregar dados" }).click()
    await expect(page.getByLabel("Descrição e orientações")).toHaveValue("Outro editor")
  }))

  for (const role of ["Owner", "Administrator", "Manager", "Instructor", "Receptionist", "Student"]) {
    test(`authorization: ${role} create and own edit`, () => withPage(role, async (page, actor) => {
      const allowed = !["Receptionist", "Student"].includes(role)
      await page.goto(`${base}/dashboard/exercises/new`)
      if (allowed) await expect(page.getByLabel("Nome do exercício")).toBeVisible()
      else await expect(page.getByRole("heading", { name: "Acesso indisponível" })).toBeVisible()
      await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
      if (allowed) await expect(page.getByLabel("Nome do exercício")).toBeVisible()
      else await expect(page.getByRole("heading", { name: "Acesso indisponível" })).toBeVisible()
      if (role === "Instructor") {
        await page.goto(`${base}/dashboard/exercises/${actor.otherId}/edit`)
        await expect(page.getByRole("heading", { name: "Acesso indisponível" })).toBeVisible()
      }
      await page.goto(`${base}/dashboard/exercises`)
      await expect(page.getByRole("link", { name: "Novo Exercício", exact: true })).toHaveCount(allowed ? 1 : 0)
    }))
  }

  test("IDOR and global: no form or data is exposed", () => withPage("Owner", async (page) => {
    const foreign = fixture.actors.find((item) => item.role === "Instructor")
    for (const id of [foreign.ownId, fixture.globalId, "11111111-1111-4111-8111-111111111111"]) {
      await page.goto(`${base}/dashboard/exercises/${id}/edit`)
      await expect(page.getByRole("heading", { name: "Exercício não encontrado" })).toBeVisible()
      await expect(page.getByLabel("Nome do exercício")).toHaveCount(0)
    }
  }))

  test("load failure: no partial form or destructive empty submit", () => withPage("Owner", async (page, actor) => {
    const url = `**/api/exercises/${actor.ownId}/edit`
    await page.route(url, (route) => route.fulfill({ status: 503, json: { title: "Indisponivel" } }))
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
    await expect(page.getByRole("heading", { name: "Não foi possível carregar os dados" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Salvar alterações" })).toHaveCount(0)
    await page.unroute(url)
    await page.getByRole("button", { name: "Tentar novamente" }).click()
    await expect(page.getByLabel("Nome do exercício")).toBeVisible()
  }))

  test("uncertain create: draft retained, submit blocked and no automatic retry", () => withPage("Owner", async (page) => {
    await page.goto(`${base}/dashboard/exercises/new`)
    await page.getByLabel("Nome do exercício").fill("Envio incerto")
    let posts = 0
    await page.route("**/api/exercises", (route) => {
      if (route.request().method() === "POST") { posts++; return route.abort("timedout") }
      return route.continue()
    })
    await page.getByRole("button", { name: "Cadastrar exercício", exact: true }).click()
    await expect(page.getByRole("link", { name: "Conferir biblioteca" })).toBeVisible()
    await expect(page.getByLabel("Nome do exercício")).toHaveValue("Envio incerto")
    await expect(page.getByRole("button", { name: "Cadastrar exercício", exact: true })).toBeDisabled()
    assert.equal(posts, 1)
  }))

  test("reference failure: selected links survive and retry loads options", () => withPage("Owner", async (page, actor) => {
    const routeUrl = "**/api/exercises/references/muscles**"
    await page.route(routeUrl, (route) => route.fulfill({ status: 503, json: { title: "Indisponivel" } }))
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
    await expect(page.getByRole("list", { name: "Músculos principais selecionados" })).toContainText("Referencia 25")
    await page.getByRole("combobox", { name: "Músculos principais", exact: true }).click()
    await expect(page.getByText("Não foi possível carregar as opções.", { exact: true })).toBeVisible()
    await expect(page.getByRole("list", { name: "Músculos principais selecionados", includeHidden: true })).toContainText("Referencia 25")
    await page.unroute(routeUrl)
    await page.getByRole("button", { name: "Tentar novamente", exact: true }).click()
    await expect(page.getByRole("option", { name: "Referencia 01", exact: true })).toBeVisible()
  }))

  test("session change: cached edit from the previous tenant is not reused", () => withPage("Owner", async (page, actor, context) => {
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
    await expect(page.getByLabel("Nome do exercício")).toBeVisible()
    const other = fixture.actors.find((item) => item.role === "Instructor")
    const jwt = await encode({ secret, token: { id: other.userId, tenantId: other.tenantId, role: other.role,
      accessToken: other.accessToken, accessTokenExpiresAt: new Date(Date.now() + 3600000).toISOString() } })
    await context.addCookies([{ name: "next-auth.session-token", value: jwt, url: base, httpOnly: true, sameSite: "Lax" }])
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
    await expect(page.getByRole("heading", { name: "Exercício não encontrado", exact: true })).toBeVisible()
    await expect(page.getByLabel("Nome do exercício")).toHaveCount(0)
  }))

  test("unsaved draft: cancel and browser Back can be declined", () => withPage("Owner", async (page) => {
    await page.goto(`${base}/dashboard/exercises`)
    await page.getByRole("link", { name: "Novo Exercício", exact: true }).click()
    await page.getByLabel("Nome do exercício").fill("Rascunho")
    page.once("dialog", (dialog) => dialog.dismiss())
    await page.getByRole("button", { name: "Cancelar", exact: true }).click()
    await expect(page.getByLabel("Nome do exercício")).toHaveValue("Rascunho")
    page.once("dialog", (dialog) => dialog.dismiss())
    await page.goBack()
    await expect(page).toHaveURL(`${base}/dashboard/exercises/new`)
    await expect(page.getByLabel("Nome do exercício")).toHaveValue("Rascunho")
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Cancelar", exact: true }).click()
    await expect(page).toHaveURL(`${base}/dashboard/exercises`)
  }))

  test("keyboard: async multiselect chooses an item without submitting", () => withPage("Owner", async (page) => {
    await page.goto(`${base}/dashboard/exercises/new`)
    const combo = page.getByRole("combobox", { name: "Músculos principais", exact: true })
    await combo.fill("01")
    await expect(page.getByRole("option", { name: "Referencia 01", exact: true })).toBeVisible()
    await combo.press("ArrowDown")
    await combo.press("Enter")
    await expect(page.getByRole("list", { name: "Músculos principais selecionados" })).toContainText("Referencia 01")
    await expect(page).toHaveURL(`${base}/dashboard/exercises/new`)
  }))

  test("empty catalogs remain optional and a minimal create succeeds", () => withPage("Administrator", async (page) => {
    await page.route("**/api/exercises/references/**", (route) => route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0 } }))
    await page.goto(`${base}/dashboard/exercises/new`)
    await page.getByLabel("Nome do exercício").fill("Somente nome")
    await page.getByRole("combobox", { name: "Músculos principais", exact: true }).click()
    await expect(page.getByText("Nenhuma opção encontrada.", { exact: true })).toBeVisible()
    await page.getByLabel("Descrição e orientações").click()
    const created = page.waitForResponse((response) => response.request().method() === "POST")
    await page.getByRole("button", { name: "Cadastrar exercício", exact: true }).click()
    assert.equal((await created).status(), 201)
    await expect(page).toHaveURL(`${base}/dashboard/exercises`)
  }))

  test("proxy: protected fields are discarded, origin and reference kind are constrained", () => withPage("Owner", async (_page, actor, context) => {
    const response = await context.request.post(`${base}/api/exercises`, { data: { name: "Escopo do servidor", description: "",
      tenantId: fixture.actors.find((item) => item.role === "Student").tenantId, role: "Owner", active: false, deleted: true, createdUser: "11111111-1111-4111-8111-111111111111" } })
    assert.equal(response.status(), 201)
    const result = await response.json()
    const persisted = await backend(actor, `/${result.id}/edit`)
    assert.equal(persisted.name, "Escopo do servidor")
    const forbidden = await context.request.post(`${base}/api/exercises`, { data: { name: "Invalido", description: "" }, headers: { origin: "https://other.invalid" } })
    assert.equal(forbidden.status(), 403)
    assert.equal((await context.request.get(`${base}/api/exercises/references/untrusted`)).status(), 404)
  }))

  for (const width of [390, 768, 1440]) {
    test(`layout: ${width}px has no overflow or overlapped form controls`, () => withPage("Owner", async (page, actor) => {
      await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
      await expect(page.getByLabel("Nome do exercício")).toBeVisible()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
      await page.screenshot({ path: path.join(screenshots, `edit-${width}.png`), fullPage: true })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      const overlapping = await page.locator("form input, form textarea, form button[type=submit]").evaluateAll((elements) => {
        const rects = elements.map((element) => element.getBoundingClientRect()).filter((rect) => rect.width && rect.height)
        return rects.some((a, i) => rects.slice(i + 1).some((b) => Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2))
      })
      assert.equal(overlapping, false)
    }, { width, height: 1000 }))
  }
}

if (phase === "integrated") {
  for (const width of [390, 768, 1440]) {
    test(`integrated long text: create, detail, edit and delete at ${width}px`, () => withPage("Owner", async (page, actor) => {
      const name = "W".repeat(196) + String(width).padStart(4, "0")
      const description = "X".repeat(10000)
      const created = await fetch("http://localhost:5195/api/exercises", {
        method: "POST", headers: { Authorization: `Bearer ${actor.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      })
      assert.equal(created.status, 201)
      const exercise = await created.json()
      let listCalls = 0, detailCalls = 0
      page.on("request", (request) => {
        const route = new URL(request.url()).pathname
        if (route === "/api/exercises") listCalls++
        if (route === `/api/exercises/${exercise.id}`) detailCalls++
      })
      await page.goto(`${base}/dashboard/exercises?scope=custom&search=${name}`)
      await expect(page.getByRole("article")).toHaveCount(1)
      assert.equal(listCalls, 1)
      assert.equal(detailCalls, 0)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await page.getByRole("button", { name: "Ver exercício", exact: true }).click()
      const sheet = page.getByRole("dialog", { name, exact: true })
      await expect(sheet.getByText(description, { exact: true })).toBeVisible()
      assert.equal(detailCalls, 1)
      assert.equal(await sheet.evaluate((element) => element.scrollWidth <= element.clientWidth), true)
      await page.screenshot({ path: path.join(screenshots, `long-detail-${width}.png`), fullPage: true })
      await sheet.getByRole("link", { name: "Editar exercício", exact: true }).click()
      await expect(page.getByLabel("Nome do exercício")).toHaveValue(name)
      await expect(page.getByLabel("Descrição e orientações")).toHaveValue(description)
      const changed = name.slice(0, -1) + "Z"
      await page.getByLabel("Nome do exercício").fill(changed)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await page.screenshot({ path: path.join(screenshots, `long-form-${width}.png`), fullPage: true })
      const saved = page.waitForResponse((response) => response.request().method() === "PUT")
      await page.getByRole("button", { name: "Salvar alterações", exact: true }).click()
      assert.equal((await saved).status(), 200)
      await expect(page).toHaveURL(`${base}/dashboard/exercises?search=${name}&scope=custom`)
      const persisted = await backend(actor, `/${exercise.id}`)
      assert.equal(persisted.name, changed)
      assert.equal(persisted.description, description)
      const deleted = await page.request.delete(`${base}/api/exercises/${exercise.id}?expectedExerciseVersion=${persisted.exerciseVersion}`, {
        headers: { Origin: base },
      })
      assert.equal(deleted.status(), 204)
      const missing = await fetch(`http://localhost:5195/api/exercises/${exercise.id}`, {
        headers: { Authorization: `Bearer ${actor.accessToken}` },
      })
      assert.equal(missing.status, 404)
    }, { width, height: 1000 }))
  }
}

if (phase === "unavailable") {
  test("unavailable references: labels retained, explicit removal required, save succeeds", () => withPage("Owner", async (page, actor) => {
    await page.goto(`${base}/dashboard/exercises/${actor.ownId}/edit`)
    await expect(page.getByRole("button", { name: "Salvar alterações", exact: true })).toBeDisabled()
    await expect(page.getByRole("alert").filter({ hasText: "referências indisponíveis" })).toBeVisible()
    await page.getByLabel("Categoria", { exact: true }).click()
    await page.getByRole("option", { name: "Sem categoria", exact: true }).click()
    const removes = page.getByRole("button", { name: /^Remover / })
    while (await removes.count()) await removes.first().click()
    const saved = page.waitForResponse((response) => response.request().method() === "PUT")
    await page.getByRole("button", { name: "Salvar alterações", exact: true }).click()
    assert.equal((await saved).status(), 200)
    const edit = await backend(actor, `/${actor.ownId}/edit`)
    assert.equal(edit.category, null)
    assert.equal(edit.muscles.length, 0)
    assert.equal(edit.equipment.length, 0)
  }))
}

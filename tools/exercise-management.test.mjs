import assert from "node:assert/strict"
import test from "node:test"
import { exerciseFormDefaults, exerciseFormInput, validateExerciseRelations } from "../src/lib/exercises/exercise-form.ts"
import { exerciseKeys } from "../src/lib/exercises/exercise-query-keys.ts"
import { exerciseLibraryHref, readExerciseLibraryState } from "../src/lib/exercises/exercise-navigation.ts"

const option = (value, unavailable = false) => ({ value, label: value, unavailable })
const scope = { tenantId: "tenant-a", userId: "user-a", role: "Instructor" }

test("empty form sends complete optional collections without security fields", () => {
  assert.deepEqual(exerciseFormInput(exerciseFormDefaults()), {
    name: "", description: "", categoryId: null, muscles: [], equipmentIds: [],
  })
})

test("edit selections rehydrate regardless of the current options page", () => {
  const fields = exerciseFormDefaults({ name: "Nome", description: "Descricao", category: { id: "category", name: "Categoria", isAvailable: true },
    muscles: [{ id: "muscle-a", name: "Primary", role: 1, isAvailable: true }, { id: "muscle-b", name: "Secondary", role: 2, isAvailable: false }],
    equipment: [{ id: "equipment", name: "Equipamento", isAvailable: false }] })
  assert.equal(fields.category.value, "category")
  assert.equal(fields.secondaryMuscles[0].unavailable, true)
  assert.equal(fields.equipment[0].unavailable, true)
  assert.match(validateExerciseRelations(fields), /indisponíveis/)
  fields.secondaryMuscles = []
  fields.equipment = []
  assert.equal(validateExerciseRelations(fields), null)
})

test("payload trims text and maps numeric read roles to stable write codes", () => {
  const fields = { ...exerciseFormDefaults(), name: "  Nome  ", description: "  Texto  ", category: option("category"),
    primaryMuscles: [option("a")], secondaryMuscles: [option("b")], equipment: [option("c")] }
  assert.deepEqual(exerciseFormInput(fields), { name: "Nome", description: "Texto", categoryId: "category",
    muscles: [{ muscleId: "a", role: "Primary" }, { muscleId: "b", role: "Secondary" }], equipmentIds: ["c"] })
})

test("a muscle cannot occur in both roles", () => {
  assert.match(validateExerciseRelations({ ...exerciseFormDefaults(), primaryMuscles: [option("a")], secondaryMuscles: [option("a")] }), /duplicadas/)
})

test("equipment cannot be repeated", () => {
  assert.match(validateExerciseRelations({ ...exerciseFormDefaults(), equipment: [option("a"), option("a")] }), /duplicadas/)
})

test("muscle limit applies across both roles", () => {
  const muscles = Array.from({ length: 50 }, (_, index) => option(String(index)))
  assert.equal(validateExerciseRelations({ ...exerciseFormDefaults(), primaryMuscles: muscles }), null)
  assert.match(validateExerciseRelations({ ...exerciseFormDefaults(), primaryMuscles: muscles, secondaryMuscles: [option("extra")] }), /50 músculos/)
})

test("equipment limit is fifty", () => {
  const equipment = Array.from({ length: 51 }, (_, index) => option(String(index)))
  assert.match(validateExerciseRelations({ ...exerciseFormDefaults(), equipment }), /50 equipamentos/)
})

test("unavailable category must be explicitly cleared", () => {
  assert.match(validateExerciseRelations({ ...exerciseFormDefaults(), category: option("a", true) }), /indisponíveis/)
})

for (const property of ["tenantId", "userId", "role"]) {
  test(`all caches are isolated by ${property}`, () => {
    const other = { ...scope, [property]: "different" }
    assert.notDeepEqual(exerciseKeys.all(scope), exerciseKeys.all(other))
    assert.notDeepEqual(exerciseKeys.detail(scope, "id"), exerciseKeys.detail(other, "id"))
    assert.notDeepEqual(exerciseKeys.references(scope, "muscles"), exerciseKeys.references(other, "muscles"))
  })
}

test("return navigation preserves only allowed library state, never an arbitrary redirect", () => {
  const state = readExerciseLibraryState(new URLSearchParams("page=3&scope=custom&search=Supino&returnTo=https://evil.test"))
  assert.equal(exerciseLibraryHref(state), "/dashboard/exercises?page=3&search=Supino&scope=custom")
  assert.equal(exerciseLibraryHref({ ...state, page: 1 }), "/dashboard/exercises?search=Supino&scope=custom")
  assert.deepEqual(readExerciseLibraryState(new URLSearchParams("page=-1&scope=invalid")), { page: 1, search: "", scope: "all" })
})

test("reference filters survive return navigation and reject invalid IDs", () => {
  const id = "11111111-1111-4111-8111-111111111111"
  const query = `page=2&scope=custom&categoryId=${id}&muscleId=${id}&equipmentId=${id}`
  const state = readExerciseLibraryState(new URLSearchParams(query))
  assert.equal(exerciseLibraryHref(state), `/dashboard/exercises?${query}`)
  assert.deepEqual(readExerciseLibraryState(new URLSearchParams("categoryId=invalid&muscleId=1&equipmentId=https://evil.test")), { page: 1, search: "", scope: "all" })
})

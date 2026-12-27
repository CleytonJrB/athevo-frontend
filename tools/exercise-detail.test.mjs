import assert from "node:assert/strict"
import test from "node:test"
import { exerciseMediaLabel, exercisePreviewUrl, exercisePageAfterDelete, safeExerciseLink, safeExerciseMediaUrl } from "../src/lib/exercises/exercise-media.ts"

const image = { type: 1, url: "https://wger.de/media/image.png", thumbnailUrl: null }
test("images and GIFs use the approved URL; thumbnails take precedence", () => {
  assert.equal(exercisePreviewUrl(image), image.url)
  assert.equal(exercisePreviewUrl({ ...image, type: 2 }), image.url)
  assert.equal(exercisePreviewUrl({ ...image, thumbnailUrl: "https://wger.de/media/thumb.png" }), "https://wger.de/media/thumb.png")
})
test("video without thumbnail never becomes an image; unknown types fail closed", () => {
  assert.equal(exercisePreviewUrl({ ...image, type: 3 }), null)
  assert.equal(exercisePreviewUrl({ ...image, type: 3, thumbnailUrl: image.url }), image.url)
  assert.equal(exercisePreviewUrl({ ...image, type: 99 }), null)
  assert.equal(exercisePreviewUrl(null), null)
})
for (const url of ["http://wger.de/media/x", "https://evil.example/media/x", "https://wger.de.evil.example/media/x", "https://wger.de/not-media/x", "https://wger.de:444/media/x", "https://user:pass@wger.de/media/x", "https://wger.de/media/x#fragment", "javascript:alert(1)", "data:image/png;base64,abc"]) {
  test(`media URL fails closed: ${url}`, () => assert.equal(safeExerciseMediaUrl(url), null))
}
test("license links support other HTTPS hosts without accepting executable links", () => {
  assert.equal(safeExerciseLink("https://creativecommons.org/licenses/by/4.0/"), "https://creativecommons.org/licenses/by/4.0/")
  assert.equal(safeExerciseLink("javascript:alert(1)"), null)
  assert.equal(safeExerciseLink("//evil.example"), null)
})
test("media type labels are driven by type, not a URL suffix", () => {
  assert.equal(exerciseMediaLabel(1), "Imagem")
  assert.equal(exerciseMediaLabel(2), "GIF")
  assert.equal(exerciseMediaLabel(3), "Vídeo")
})
test("deleting the last item steps back without discarding a valid page", () => {
  assert.equal(exercisePageAfterDelete(2, 11, 10), 1)
  assert.equal(exercisePageAfterDelete(2, 12, 10), 2)
  assert.equal(exercisePageAfterDelete(1, 1, 10), 1)
  assert.equal(exercisePageAfterDelete(8, 11, 10), 1)
})

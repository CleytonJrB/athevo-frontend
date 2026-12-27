import assert from "node:assert/strict"
import test from "node:test"
import { exerciseLibraryView } from "../src/lib/exercises/exercise-library-state.ts"

const state = { sessionLoading: false, ready: true, pending: false, error: false, paused: false, total: 2, filtered: false }
test("a disabled query without valid session/context is an error, not an endless loading", () => {
  assert.equal(exerciseLibraryView({ ...state, ready: false, pending: true }), "context-error")
  assert.equal(exerciseLibraryView({ ...state, ready: false, error: true }), "context-error")
})
test("only actual session loading has precedence over unavailable context", () => {
  assert.equal(exerciseLibraryView({ ...state, ready: false, pending: true, sessionLoading: true }), "loading")
})
test("a paused query is offline, not a pending skeleton or stale results", () => {
  assert.equal(exerciseLibraryView({ ...state, pending: true, paused: true }), "offline")
  assert.equal(exerciseLibraryView({ ...state, error: true, paused: true }), "offline")
})
test("API errors never display stale records or a false empty library", () => {
  assert.equal(exerciseLibraryView({ ...state, error: true }), "error")
  assert.equal(exerciseLibraryView({ ...state, total: 0, error: true }), "error")
})
test("pending, empty, filtered empty and success remain distinct", () => {
  assert.equal(exerciseLibraryView({ ...state, pending: true }), "loading")
  assert.equal(exerciseLibraryView({ ...state, total: 0 }), "empty")
  assert.equal(exerciseLibraryView({ ...state, total: 0, filtered: true }), "filtered-empty")
  assert.equal(exerciseLibraryView(state), "ready")
})

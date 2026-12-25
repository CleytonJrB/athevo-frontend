import assert from "node:assert/strict"
import test from "node:test"
import { isSameOriginWriteRequest } from "../src/lib/api/request-origin.ts"

const request = (headers, url = "http://localhost:3000/api/exercises") => new Request(url, { method: "POST", headers })

for (const host of ["localhost:3000", "192.168.1.3:3000", "[::1]:3000"]) {
  test(`same-origin writes accept the actual Host ${host}`, () => {
    assert.equal(isSameOriginWriteRequest(request({ host, origin: `http://${host}`, "sec-fetch-site": "same-origin" })), true)
  })
}

test("HTTPS and normalized default ports are supported", () => {
  assert.equal(isSameOriginWriteRequest(request({ host: "gym.example:443", origin: "https://gym.example" }, "https://internal/api/exercises")), true)
})

for (const origin of ["https://evil.example", "http://sub.gym.example:3000", "http://gym.example:4000", "https://gym.example:3000", "null", "invalid", "http://gym.example:3000/path"]) {
  test(`rejects mismatched or invalid origin ${origin}`, () => {
    assert.equal(isSameOriginWriteRequest(request({ host: "gym.example:3000", origin })), false)
  })
}

test("cross-site requests are refused even without Origin", () => {
  assert.equal(isSameOriginWriteRequest(request({ "sec-fetch-site": "cross-site" })), false)
})

test("forwarded Host cannot authorize an unrelated origin", () => {
  assert.equal(isSameOriginWriteRequest(request({ host: "gym.example:3000", origin: "http://evil.example:3000", "x-forwarded-host": "evil.example:3000" })), false)
})

test("Host takes precedence over the internal URL", () => {
  assert.equal(isSameOriginWriteRequest(request({ host: "gym.example:3000", origin: "http://localhost:3000" })), false)
})

test("requests without Host fall back to URL; clients without Origin retain existing behavior", () => {
  assert.equal(isSameOriginWriteRequest(request({ origin: "http://localhost:3000" })), true)
  assert.equal(isSameOriginWriteRequest(request({})), true)
})

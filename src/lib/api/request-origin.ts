export function isSameOriginWriteRequest(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false
  const origin = request.headers.get("origin")
  if (!origin) return true

  try {
    const requestUrl = new URL(request.url)
    const source = new URL(origin)
    // Next may use an internal hostname in request.url; Host is the browser's target.
    // Do not accept arbitrary x-forwarded-host values as an additional allowed origin.
    const target = new URL(`${requestUrl.protocol}//${request.headers.get("host") ?? requestUrl.host}`)
    return ["http:", "https:"].includes(source.protocol)
      && origin === source.origin
      && target.username === "" && target.password === ""
      && target.pathname === "/" && !target.search && !target.hash
      && source.origin === target.origin
  } catch {
    return false
  }
}

"use client"

import { useEffect, useRef } from "react"

const message = "Você possui alterações não salvas. Sair e descartar essas alterações?"
const contextChangeEvent = "app:before-context-change"

export function confirmUnsavedContextChange() {
  return window.dispatchEvent(new Event(contextChangeEvent, { cancelable: true }))
}

export function useUnsavedChanges(active: boolean) {
  const allowed = useRef(false)
  const sentinel = useRef(false)
  useEffect(() => {
    if (!active) {
      if (sentinel.current && !allowed.current) {
        sentinel.current = false
        window.history.back()
      }
      return
    }
    const url = window.location.href
    const pushSentinel = () => {
      window.history.pushState({ ...window.history.state, exerciseDraftGuard: true }, "", url)
      sentinel.current = true
    }
    if (!sentinel.current) pushSentinel()
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!allowed.current) { event.preventDefault(); event.returnValue = "" }
    }
    const beforeContextChange = (event: Event) => {
      if (!event.defaultPrevented && !allowed.current && !window.confirm(message)) event.preventDefault()
    }
    const click = (event: MouseEvent) => {
      const anchor = (event.target as Element)?.closest?.("a[href]")
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank" || anchor.hasAttribute("download")
        || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
      if (anchor.href === window.location.href || allowed.current) return
      if (!window.confirm(message)) { event.preventDefault(); event.stopPropagation() }
      else allowed.current = true
    }
    const pop = (event: PopStateEvent) => {
      if (allowed.current) return
      event.stopImmediatePropagation()
      sentinel.current = false
      if (!window.confirm(message)) pushSentinel()
      else { allowed.current = true; window.history.back() }
    }
    window.addEventListener("beforeunload", beforeUnload)
    window.addEventListener(contextChangeEvent, beforeContextChange)
    document.addEventListener("click", click, true)
    window.addEventListener("popstate", pop, true)
    return () => {
      window.removeEventListener("beforeunload", beforeUnload)
      window.removeEventListener(contextChangeEvent, beforeContextChange)
      document.removeEventListener("click", click, true)
      window.removeEventListener("popstate", pop, true)
    }
  }, [active])
  return {
    allowNavigation: () => { allowed.current = true },
    confirmDiscard: () => !active || window.confirm(message),
  }
}

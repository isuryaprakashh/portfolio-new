'use client'

import { useLayoutEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import MARKUP from './markup'
import initHome from './initHome'

// MARKUP is an HTML string, so internal links are plain <a> tags: route them through the Next router
// so going to a post and coming back stays a client-side navigation.
function internalPath(a) {
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null
  const href = a.getAttribute('href')
  if (!href || href.startsWith('#')) return null
  let url
  try { url = new URL(a.href) } catch { return null }
  if (url.origin !== location.origin) return null
  if (url.pathname === location.pathname && url.search === location.search) return null
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return null // static files such as the résumé PDF
  return url.pathname + url.search + url.hash
}

export default function Home() {
  const ref = useRef(null)
  const router = useRouter()

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    // initHome changes its DOM; start every re-run (StrictMode, Fast Refresh) from pristine markup
    if (root.hasAttribute('data-ready')) root.innerHTML = MARKUP
    root.setAttribute('data-ready', '')
    const stop = initHome(root)
    const ac = new AbortController()
    const link = (e) => { const a = e.target instanceof Element ? e.target.closest('a[href]') : null; return a && root.contains(a) ? a : null }
    root.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const path = internalPath(link(e))
      if (!path) return
      e.preventDefault()
      router.push(path)
    }, { signal: ac.signal })
    const warm = (e) => { const path = internalPath(link(e)); if (path) router.prefetch(path) }
    root.addEventListener('pointerover', warm, { signal: ac.signal, passive: true })
    root.addEventListener('focusin', warm, { signal: ac.signal })
    return () => { ac.abort(); stop() }
  }, [router])

  return <div ref={ref} className="hm" dangerouslySetInnerHTML={{ __html: MARKUP }} suppressHydrationWarning />
}

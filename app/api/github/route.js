import { NextResponse } from 'next/server'

// The last year of GitHub contributions for the home page calendar, cached for six hours.
// Source: github-contributions-api.jogruber.de (reads the public contribution graph; no token needed).
const USER = 'isuryaprakashh'
const CACHE = { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' }

export async function GET() {
  try {
    const r = await fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, { next: { revalidate: 21600 } })
    if (!r.ok) throw new Error(`upstream ${r.status}`)
    const j = await r.json()
    const days = Array.isArray(j.contributions) ? j.contributions : []
    if (!days.length) throw new Error('empty')
    const n = days.map((d) => d.count | 0)
    return NextResponse.json({
      start: days[0].date,
      n,
      l: days.map((d) => Math.max(0, Math.min(4, d.level | 0))).join(''),
      total: j.total && typeof j.total.lastYear === 'number' ? j.total.lastYear : n.reduce((s, c) => s + c, 0),
    }, { headers: CACHE })
  } catch {
    return NextResponse.json({ error: 'Could not load GitHub activity' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}

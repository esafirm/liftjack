import { flushSync } from 'react-dom'
import { router } from 'expo-router'
import type { Move, Part } from './pageTransition'
import '../theme/pageTransition.css'

export type { Move, Part }

// Page changes run through the browser's View Transitions: it holds a picture of the old page, the
// router puts up the new one, and theme/pageTransition.css moves one into the other by `data-move`.
// A browser without them, or a person who asked for less motion, gets the plain change.
//
// An element marked with `part(..)` on both sides travels instead of fading with the page: the name
// of a row becomes the title of the page it opens, and the white button stays under the thumb.

// The page is a still picture while the new one renders, so a slow render goes on without it.
const LONGEST_WAIT = 400
const PAGE_WAIT = 120

const PARTS = {
  title: 'page-title',
  cta: 'page-cta',
  figure: 'page-figure',
  bar: 'page-bar',
  barbell: 'page-barbell',
} as const
type Named = keyof typeof PARTS

export const part = (name: Part): object => ({ dataSet: { part: name } })

export const animatesMoves = () =>
  typeof document !== 'undefined' && 'startViewTransition' in document && !document.hidden
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

const onScreen = (el: Element) => {
  // The other tabs stay laid out under the one on show.
  if (el.parentElement?.closest('[aria-hidden="true"]')) return false
  const box = el.getBoundingClientRect()
  return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight
}
// The last one: a dialog is drawn over the page and comes after it.
const shown = (name: Part) => Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)).filter(onScreen).at(-1)

let pressed: HTMLElement | null = null
let opened: { title: string; row: HTMLElement } | null = null
export const openedTitle = () => opened?.title

const rowTitle = () => pressed?.querySelector<HTMLElement>('[data-part="row-title"]') ?? undefined

// The row a page goes back to: the one that opened it, else the one with its name.
function rowFor(title: string | null | undefined) {
  if (!title) return undefined
  if (opened?.title === title && opened.row.isConnected && onScreen(opened.row)) return opened.row
  return Array.from(document.querySelectorAll<HTMLElement>('[data-part="row-title"]')).find((el) => el.textContent === title && onScreen(el))
}

// Which elements travel in each move. The tab bar is left out where a dialog covers it, as a named
// element is drawn over the page.
const TRAVELS: Record<Move, readonly Named[]> = {
  push: ['title', 'bar'],
  pop: ['title', 'bar'],
  next: ['bar'],
  previous: ['bar'],
  rise: ['cta', 'figure'],
  lower: ['cta', 'figure'],
  enter: ['barbell'],
  leave: ['barbell'],
  step: ['cta', 'title'],
  fade: [],
}

let running: ViewTransition | null = null

// What each move takes along first of all: worth a moment's wait for the page that holds it.
const LEADS: Partial<Record<Move, Named>> = { push: 'title', pop: 'title', rise: 'cta', lower: 'cta' }

function run(move: Move, change: () => void, settled?: () => Promise<void>) {
  const named: HTMLElement[] = []
  const name = (key: Named, el: HTMLElement | undefined) => {
    if (!el) return
    el.style.viewTransitionName = PARTS[key]
    named.push(el)
  }
  const clear = () => { for (const el of named.splice(0)) el.style.viewTransitionName = '' }
  running?.skipTransition()

  const title = move === 'push' ? rowTitle() : shown('title')
  if (move === 'push') opened = title ? { title: title.textContent ?? '', row: title } : null
  for (const key of TRAVELS[move]) name(key, key === 'title' ? title : shown(key))
  const lead = LEADS[move]
  const leads = !!lead && named.some((el) => el.style.viewTransitionName === PARTS[lead])
  const old = new Set(settled ? named : [])

  const arriving = (key: Named) => {
    const el = key !== 'title' ? shown(key) : move === 'pop' ? rowFor(title?.textContent) : shown('title')
    return el && (key === 'bar' || !old.has(el)) ? el : undefined
  }

  document.documentElement.dataset.move = move
  const transition = document.startViewTransition(async () => {
    if (settled) { change(); await settled() } else flushSync(change)
    // The address changes a moment before the page is up.
    if (settled && leads) await until(() => !!arriving(lead), PAGE_WAIT)
    clear()
    for (const key of TRAVELS[move]) name(key, arriving(key))
  })
  running = transition
  transition.ready.catch(() => {})
  transition.finished.catch(() => {}).finally(() => {
    clear()
    if (running !== transition) return
    running = null
    delete document.documentElement.dataset.move
  })
}

/** Runs `change`, a state update that replaces what is on screen, as `move`. */
export function changeView(move: Move, change: () => void) {
  if (!animatesMoves()) { change(); return }
  run(move, change)
}

// Timers, because nothing is painted meanwhile and animation frames do not come.
const until = (ready: () => boolean, longest: number) => new Promise<void>((resolve) => {
  const end = performance.now() + longest
  const look = () => { if (ready() || performance.now() > end) resolve(); else setTimeout(look, 4) }
  look()
})
const SIGNED_OUT = ['/login', '/google']

/** The same for a change that ends in another address. */
export function changePage(move: Move, change: () => void) {
  if (!animatesMoves()) { change(); return }
  const from = location.href
  const there = () => (move === 'enter' ? !SIGNED_OUT.includes(location.pathname) : location.href !== from)
  run(move, change, () => until(there, LONGEST_WAIT))
}

const GYM = '/workouts/active'
const pathOf = (to: unknown) => (typeof to === 'string' ? to : (to as { pathname?: string } | undefined)?.pathname) ?? ''

function moveOf(method: string, to: unknown): Move {
  if (pathOf(to) === GYM) return 'rise'
  if (location.pathname === GYM) return 'lower'
  if (method === 'back' || method === 'dismissTo') return 'pop'
  return method === 'replace' ? 'fade' : 'push'
}

let installed = false
/** Every move the app makes itself goes through `router`. The browser's own Back is left to it. */
export function animateRouter() {
  if (installed || typeof document === 'undefined') return
  installed = true
  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target : null
    pressed = el?.closest<HTMLElement>('[data-part="row"]') ?? el?.closest<HTMLElement>('a, button, [role="button"]') ?? null
  }, true)
  // Expo Router fills in these methods once it has mounted, and again if it remounts.
  const methods = router as unknown as Record<string, (...args: unknown[]) => void>
  for (const method of ['push', 'navigate', 'replace', 'back', 'dismissTo']) {
    let real = methods[method]
    Object.defineProperty(methods, method, {
      configurable: true,
      enumerable: true,
      get: () => (...args: unknown[]) => {
        const same = pathOf(args[0]) === location.pathname
        if (same) real(...args)
        else changePage(moveOf(method, args[0]), () => real(...args))
      },
      set: (next: typeof real) => { real = next },
    })
  }
}

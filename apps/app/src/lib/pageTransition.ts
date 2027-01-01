// How one view gives way to the next. Only the browser build animates it (pageTransition.web.ts);
// a native stack has its own push and pop.
export type Move = 'push' | 'pop' | 'next' | 'previous' | 'rise' | 'lower' | 'enter' | 'leave' | 'step' | 'fade'

/** Whether moves are animated here, for what has an entrance of its own to leave out. */
export const animatesMoves = () => false

/** Runs `change`, a state update that replaces what is on screen, as `move`. */
export const changeView = (_move: Move, change: () => void) => change()

/** The same for a change that ends in another address. */
export const changePage = (_move: Move, change: () => void) => change()

/** The name of the row that opened this page, so the page can show it before its data is here. */
export const openedTitle = (): string | undefined => undefined

/** What an element is to a move: see pageTransition.web.ts. */
export const part = (_name: Part): object => ({})
export type Part = 'row' | 'row-title' | 'title' | 'cta' | 'figure' | 'bar' | 'barbell'

export function animateRouter() {}

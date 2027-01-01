// The two calls the web files make; the package ships no types of its own.
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react'
  export function createPortal(children: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactPortal
  export function flushSync<T>(change: () => T): T
}

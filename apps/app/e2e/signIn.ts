import type { APIRequestContext, Page } from '@playwright/test'
import { API_BASE, BASE_URL } from './config'

// The suite runs against `wrangler dev` with DEV_SIGN_IN, where the server takes `as` at its word instead of
// sending the browser to Google. Everything after that is what a real sign-in does. Accounts are never
// swept: the database of a dev server is a throwaway.

export type Session = { token: string; refresh_token: string; user: { id: number; email: string } }

/** An account nobody has signed in to yet, and its first session. Already past the welcome questions. */
export async function newSession(api: APIRequestContext, email: string): Promise<Session> {
  const start = await api.get(`${API_BASE}/auth/google/start?as=${encodeURIComponent(email)}`, { maxRedirects: 0 })
  const ticket = start.headers()['set-cookie']?.match(/(?:^|\n)(google=[^;]+)/)?.[1]
  if (!ticket) throw new Error(`no dev sign-in (${start.status()}): start the server with --var DEV_SIGN_IN:true`)
  const res = await api.post(`${API_BASE}/auth/google/finish`, { headers: { Cookie: ticket } })
  if (!res.ok()) throw new Error(`sign-in as ${email} failed (${res.status()}): ${await res.text()}`)
  const session: Session = (await res.json()).data
  await api.put(`${API_BASE}/settings`, { headers: { Authorization: `Bearer ${session.token}` }, data: { onboarded: true } })
  return session
}

/** What the browser of someone signed in holds, as a Playwright storage state. */
export const storageStateOf = (s: Session) => ({
  cookies: [],
  origins: [{
    origin: new URL(BASE_URL).origin,
    localStorage: [
      { name: 'access_token', value: s.token },
      { name: 'refresh_token', value: s.refresh_token },
      { name: 'user', value: JSON.stringify(s.user) },
    ],
  }],
})

/** Signs in through the app, from where Google would send the browser back. */
export async function signIn(page: Page, email: string) {
  await page.goto(`/api/v1/auth/google/start?as=${encodeURIComponent(email)}`)
  await page.waitForURL((url) => !url.pathname.startsWith('/google'), { timeout: 20000 })
}

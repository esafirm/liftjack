import { createAuthStore } from './auth'
import { createMemoryStorage } from '../testing/memoryStorage'
import { STORAGE_KEYS } from '../storage'
import type { LiftjackClient } from '../client'
import type { AuthResponse } from '../types'

const fakeAuthResponse: AuthResponse = {
  token: 'access-123',
  refresh_token: 'refresh-456',
  user: { id: 1, email: 'demo@liftjack.local', created_at: '2026-01-01T00:00:00Z' },
}

const fakeClient = () => ({ authAPI: { google: async () => fakeAuthResponse } }) as unknown as LiftjackClient

describe('auth store (storage-adapter DI)', () => {
  it('logout clears storage and state', async () => {
    const storage = createMemoryStorage()
    const useAuth = createAuthStore(fakeClient(), storage)
    await useAuth.getState().google()

    await useAuth.getState().logout()

    expect(useAuth.getState().isAuthenticated).toBe(false)
    expect(await storage.get(STORAGE_KEYS.access)).toBeNull()
    expect(await storage.get(STORAGE_KEYS.user)).toBeNull()
  })

  it('hydrate restores auth state from seeded storage', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.access]: 'seeded-token',
      [STORAGE_KEYS.user]: JSON.stringify(fakeAuthResponse.user),
    })
    const useAuth = createAuthStore(fakeClient(), storage)

    expect(useAuth.getState().isHydrated).toBe(false)
    await useAuth.getState().hydrate()

    const state = useAuth.getState()
    expect(state.isHydrated).toBe(true)
    expect(state.isAuthenticated).toBe(true)
    expect(state.user?.email).toBe('demo@liftjack.local')
  })
})

describe('auth store logout and the server', () => {
  const signedIn = () =>
    createMemoryStorage({
      [STORAGE_KEYS.access]: 'access-123',
      [STORAGE_KEYS.refresh]: 'refresh-456',
      [STORAGE_KEYS.user]: JSON.stringify(fakeAuthResponse.user),
    })
  const withLogout = (logout: (t: string) => unknown, me?: () => Promise<unknown>) =>
    ({ authAPI: { logout }, userAPI: { me } }) as unknown as LiftjackClient

  it('tells the server which refresh token to retire', async () => {
    const logout = jest.fn(async () => ({}))
    const useAuth = createAuthStore(withLogout(logout), signedIn())
    await useAuth.getState().logout()
    expect(logout).toHaveBeenCalledWith('refresh-456')
  })

  it('does not wait for a server that never answers', async () => {
    const storage = signedIn()
    const useAuth = createAuthStore(withLogout(() => new Promise(() => {})), storage)
    await useAuth.getState().logout()
    expect(useAuth.getState().isAuthenticated).toBe(false)
    expect(await storage.get(STORAGE_KEYS.refresh)).toBeNull()
  })

  it('signs out when the request fails, or throws before it starts', async () => {
    for (const logout of [async () => { throw new Error('offline') }, () => { throw new Error('sync') }]) {
      const storage = signedIn()
      const useAuth = createAuthStore(withLogout(logout), storage)
      await useAuth.getState().logout()
      expect(useAuth.getState().isAuthenticated).toBe(false)
      expect(await storage.get(STORAGE_KEYS.access)).toBeNull()
    }
  })

  it('sends nothing when there is no refresh token to retire', async () => {
    const logout = jest.fn(async () => ({}))
    const useAuth = createAuthStore(withLogout(logout), createMemoryStorage())
    await useAuth.getState().logout()
    expect(logout).not.toHaveBeenCalled()
  })

  it('hydrate refreshes the cached user in the background and survives a failure', async () => {
    const storage = signedIn()
    const fresh = { ...fakeAuthResponse.user, email: 'new@example.com' }
    const useAuth = createAuthStore(withLogout(jest.fn(), async () => fresh), storage)
    await useAuth.getState().hydrate()
    await new Promise((r) => setTimeout(r, 0))
    expect(useAuth.getState().user?.email).toBe('new@example.com')
    expect(JSON.parse((await storage.get(STORAGE_KEYS.user))!).email).toBe('new@example.com')

    const offline = createAuthStore(withLogout(jest.fn(), async () => { throw new Error('offline') }), signedIn())
    await offline.getState().hydrate()
    await new Promise((r) => setTimeout(r, 0))
    expect(offline.getState().isAuthenticated).toBe(true)
  })
})

describe('auth store google', () => {
  it('google signs in with what the server answers', async () => {
    const storage = createMemoryStorage()
    const useAuth = createAuthStore(fakeClient(), storage)

    await useAuth.getState().google()

    expect(useAuth.getState()).toMatchObject({ isAuthenticated: true, user: fakeAuthResponse.user })
    expect(await storage.get(STORAGE_KEYS.access)).toBe('access-123')
    expect(await storage.get(STORAGE_KEYS.refresh)).toBe('refresh-456')
  })

  it('a refused google leaves the person signed out and throws', async () => {
    const storage = createMemoryStorage()
    const client = { authAPI: { google: async () => { throw new Error('refused') } } } as unknown as LiftjackClient
    const useAuth = createAuthStore(client, storage)
    await expect(useAuth.getState().google()).rejects.toThrow('refused')
    expect(useAuth.getState()).toMatchObject({ isAuthenticated: false })
    expect(await storage.get(STORAGE_KEYS.access)).toBeNull()
  })
})

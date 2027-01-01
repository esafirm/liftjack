import { create } from 'zustand'
import * as types from '../types'
import { StorageAdapter, STORAGE_KEYS } from '../storage'
import type { LiftjackClient } from '../client'

export interface AuthStore {
  user: types.User | null
  isAuthenticated: boolean
  isHydrated: boolean            // true once initial storage read completes
  hydrate:   () => Promise<void>
  /** Signs in the person who just came back from Google. Throws the refusal. */
  google:    () => Promise<void>
  logout:    () => Promise<void>
}

// Factory — bind the store to a platform client + storage adapter. Unlike the web
// store (synchronous localStorage read at module init), initial auth state is loaded
// asynchronously via `hydrate()`, called once at app startup.
export function createAuthStore(client: LiftjackClient, storage: StorageAdapter) {
  const useStore = create<AuthStore>((set) => ({
    user: null,
    isAuthenticated: false,
    isHydrated: false,

    hydrate: async () => {
      const [token, userStr] = await Promise.all([
        storage.get(STORAGE_KEYS.access),
        storage.get(STORAGE_KEYS.user),
      ])
      const user = userStr ? (JSON.parse(userStr) as types.User) : null
      set({ user, isAuthenticated: !!token && !!user, isHydrated: true })
      // The address can have changed at Google, or from another device, since this copy was kept.
      // Not awaited and never fatal: offline, the cached copy is what there is.
      if (token && user) {
        try {
          void Promise.resolve(client.userAPI.me()).then(async (fresh) => {
            if (!fresh || !useStore.getState().isAuthenticated) return
            await storage.set(STORAGE_KEYS.user, JSON.stringify(fresh))
            useStore.setState({ user: fresh })
          }).catch(() => {})
        } catch {
          // best-effort
        }
      }
    },

    google: async () => {
      const data = await client.authAPI.google()
      await storage.set(STORAGE_KEYS.access, data.token)
      await storage.set(STORAGE_KEYS.refresh, data.refresh_token)
      await storage.set(STORAGE_KEYS.user, JSON.stringify(data.user))
      set({ user: data.user, isAuthenticated: true })
    },

    logout: async () => {
      // Read before the storage is cleared, sent after, and never awaited: signing out has to
      // work with no network, and what the server learns is a courtesy (it stops a copied
      // refresh token living out its 30 days), not a precondition. Any failure, including a
      // client without the method, is swallowed for the same reason.
      const refreshToken = await storage.get(STORAGE_KEYS.refresh)
      await storage.remove(STORAGE_KEYS.access)
      await storage.remove(STORAGE_KEYS.refresh)
      await storage.remove(STORAGE_KEYS.user)
      set({ user: null, isAuthenticated: false })
      if (refreshToken) {
        try {
          void Promise.resolve(client.authAPI.logout(refreshToken)).catch(() => {})
        } catch {
          // best-effort
        }
      }
    },

  }))
  return useStore
}

import { create } from 'zustand'
import * as api from '../services/api.js'

// Only the admin's profile is held here; tokens stay in HttpOnly cookies.
export const useAuth = create((set) => ({
  admin: null,
  status: 'unknown', // unknown | in | out | error
  check: async () => {
    set({ status: 'unknown' })
    try {
      set({ admin: await api.getMe(), status: 'in' })
    } catch (error) {
      const signedOut = [401, 403].includes(error.response?.status)
      set({ admin: null, status: signedOut ? 'out' : 'error' })
    }
  },
  login: async (values) => set({ admin: await api.login(values), status: 'in' }),
  logout: async () => {
    try {
      await api.logout()
    } catch (error) {
      if (error.response?.status !== 401) throw error // still signed in on the server
    }
    set({ admin: null, status: 'out' })
  },
  expire: () => set({ admin: null, status: 'out' }),
}))

// `wrangler dev` serves the app and its API from one address. BASE_URL is for another port.
export const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '')

export const API_BASE = `${BASE_URL}/api/v1`


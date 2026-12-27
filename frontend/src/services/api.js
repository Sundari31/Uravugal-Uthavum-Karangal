import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15000,
  withCredentials: true,
})
const csrf = () => document.cookie.match(/(?:^|; )uuk_csrf=([^;]+)/)?.[1]

api.interceptors.request.use((config) => {
  if (config.method !== 'get' && csrf()) config.headers['X-CSRF-Token'] = csrf()
  return config
})

// One refresh at a time, across tabs too: a refresh token can only be used once.
let refreshing = null
const refresh = () => {
  const seen = csrf()
  const run = () => (csrf() !== seen ? Promise.resolve() : api.post('/auth/refresh'))
  refreshing ??= (navigator.locks ? navigator.locks.request('uuk-refresh', run) : run())
    .finally(() => { refreshing = null })
  return refreshing
}

api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  const protectedCall = config?.url.startsWith('/admin') || ['/auth/me', '/auth/logout'].includes(config?.url)
  if (response?.status !== 401 || !protectedCall || config.retried || !csrf()) throw error
  await refresh()
  return api({ ...config, retried: true })
})

const get = (url, params) => api.get(url, { params }).then((r) => r.data)

export const getOrganization = () => get('/organization')
export const getFinanceSummary = () => get('/finance/summary')
export const getStatistics = () => get('/statistics')
export const getCategories = () => get('/categories')
export const getMonthly = () => get('/finance/monthly')
export const getCategoryWise = () => get('/finance/category-wise')
export const getDonations = (params) => get('/donations', params)
export const getExpenses = (params) => get('/expenses', params)
export const getActivities = (params) => get('/activities', params)
export const getActivity = (slug) => get(`/activities/${encodeURIComponent(slug)}`)
export const sendContact = (body) => api.post('/contact', body).then((r) => r.data)

export const login = (body) => api.post('/auth/login', body).then((r) => r.data)
export const logout = () => api.post('/auth/logout')
export const getMe = () => get('/auth/me')
export const getDashboard = () => get('/admin/dashboard')

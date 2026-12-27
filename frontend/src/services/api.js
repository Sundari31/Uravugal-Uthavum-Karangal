import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15000,
  withCredentials: true,
})

export const getFinanceSummary = () => api.get('/finance/summary').then((r) => r.data)
export const getStatistics = () => api.get('/statistics').then((r) => r.data)
export const getCategories = () => api.get('/categories').then((r) => r.data)

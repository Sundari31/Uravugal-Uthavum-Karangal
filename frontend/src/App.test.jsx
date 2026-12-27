import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.jsx'
import * as api from './services/api.js'
import { formatPaise } from './utils/money.js'

vi.mock('./services/api.js')
window.scrollTo = () => {}
afterEach(cleanup)

const open = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)

test('formats paise with Indian grouping', () => {
  expect(formatPaise(12345650)).toBe('₹1,23,456.5')
})

test('home shows figures from the API', async () => {
  api.getFinanceSummary.mockResolvedValue({ total_donations_paise: 5000000, total_expenses_paise: 2350000, available_balance_paise: 2650000, last_updated: null })
  api.getStatistics.mockResolvedValue({ total_donors: 3, activities_completed: 1 })
  open('/')
  expect(await screen.findByText('₹26,500')).toBeTruthy()
})

test('home shows an error state when the API fails', async () => {
  api.getFinanceSummary.mockRejectedValue(new Error('down'))
  api.getStatistics.mockRejectedValue(new Error('down'))
  open('/')
  expect(await screen.findByRole('alert')).toBeTruthy()
})

test('unknown address shows the 404 page', () => {
  open('/nope')
  expect(screen.getByText('Page not found')).toBeTruthy()
})

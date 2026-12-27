import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.jsx'
import * as api from './services/api.js'
import { formatPaise, toPaise } from './utils/money.js'

vi.mock('./services/api.js')
window.scrollTo = () => {}
afterEach(cleanup)
beforeEach(() => {
  vi.resetAllMocks()
  const empty = { items: [], total: 0, page: 1, page_size: 10 }
  api.getOrganization.mockResolvedValue({})
  api.getFinanceSummary.mockResolvedValue({ total_donations_paise: 5000000, total_refunds_paise: 0, total_expenses_paise: 2350000, available_balance_paise: 2650000, last_updated: null })
  api.getStatistics.mockResolvedValue({ total_donors: 3, activities_completed: 1 })
  api.getCategories.mockResolvedValue([{ id: 'c1', name: 'Food Assistance' }])
  api.getMonthly.mockResolvedValue([])
  api.getActivities.mockResolvedValue(empty)
  api.getDonations.mockResolvedValue(empty)
  api.getExpenses.mockResolvedValue(empty)
})

const open = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

test('money helpers', () => {
  expect(formatPaise(12345650)).toBe('₹1,23,456.5')
  expect([toPaise('0.29'), toPaise('250.5'), toPaise('-1'), toPaise('1.234'), toPaise('abc')]).toEqual([29, 25050, null, null, null])
})

test('home shows figures from the API', async () => {
  open('/')
  expect((await screen.findAllByText('₹26,500')).length).toBeGreaterThan(0)
})

test('home shows an error state when the API fails', async () => {
  api.getFinanceSummary.mockRejectedValue(new Error('down'))
  open('/')
  expect(await screen.findByRole('alert')).toBeTruthy()
})

test('donate form validates a custom amount', async () => {
  open('/donate')
  await screen.findByRole('option', { name: 'Food Assistance' })
  type('Custom amount (₹)', '0')
  fireEvent.click(screen.getByText('Check my details'))
  expect(await screen.findByText(/Enter an amount from/)).toBeTruthy()
  expect(screen.getByText('Enter your name')).toBeTruthy()
})

test('contact form sends to the API', async () => {
  api.sendContact.mockResolvedValue({ message: 'Thank you.' })
  open('/contact')
  await screen.findByText('Send message')
  type('Name', 'Test Person'); type('Email', 'a@example.test'); type('Subject', 'Hello'); type('Message', 'A long enough message')
  fireEvent.click(screen.getByText('Send message'))
  expect(await screen.findByText('Thank you.')).toBeTruthy()
  expect(api.sendContact).toHaveBeenCalledOnce()
})

test('unknown address shows the 404 page', () => {
  open('/nope')
  expect(screen.getByText('Page not found')).toBeTruthy()
})

test('admin pages redirect to sign in when signed out', async () => {
  api.getMe.mockRejectedValue({ response: { status: 401 } })
  open('/admin')
  expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeTruthy()
  expect(api.getDashboard).not.toHaveBeenCalled()
})

test('login shows the server message on failure', async () => {
  api.login.mockRejectedValue({ response: { data: { error: { message: 'Email or password is incorrect' } } } })
  open('/admin/login')
  await screen.findByRole('button', { name: 'Sign in' })
  type('Email address', 'a@example.test'); type('Password', 'wrong')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByText('Email or password is incorrect')).toBeTruthy()
})

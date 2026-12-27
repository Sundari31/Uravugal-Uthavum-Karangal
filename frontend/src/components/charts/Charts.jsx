import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatPaise } from '../../utils/money.js'

// Validated colour-blind-safe order. A table accompanies every chart.
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac']
const short = (p) => new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(p / 100)
const axes = (
  <>
    <CartesianGrid stroke="#e5e7eb" vertical={false} />
    <XAxis dataKey="month" tickLine={false} fontSize={12} />
    <YAxis tickFormatter={short} tickLine={false} axisLine={false} fontSize={12} width={48} />
    <Tooltip formatter={(v) => formatPaise(v)} />
  </>
)

export function ChartCard({ title, children, columns, rows }) {
  return (
    <figure className="card min-w-0">
      <figcaption className="mb-3 font-heading font-semibold">{title}</figcaption>
      {children}
      {rows && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">View as table</summary>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full text-left">
              <thead><tr>{columns.map((c) => <th key={c} className="py-1 pr-3">{c}</th>)}</tr></thead>
              <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((v, i) => <td key={i} className="py-1 pr-3">{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  )
}

const Frame = ({ children }) => <ResponsiveContainer width="100%" height={260}>{children}</ResponsiveContainer>

export function DonationsVsExpenses({ data }) {
  return (
    <ChartCard title="Monthly donations vs expenses" columns={['Month', 'Donations', 'Expenses']}
      rows={data.map((m) => [m.month, formatPaise(m.donations_paise), formatPaise(m.expenses_paise)])}>
      <Frame>
        <BarChart data={data} barGap={2}>{axes}<Legend />
          <Bar isAnimationActive={false} dataKey="donations_paise" name="Donations" fill={COLORS[0]} radius={[4, 4, 0, 0]} maxBarSize={32} />
          <Bar isAnimationActive={false} dataKey="expenses_paise" name="Expenses" fill={COLORS[1]} radius={[4, 4, 0, 0]} maxBarSize={32} />
        </BarChart>
      </Frame>
    </ChartCard>
  )
}

export function DonationGrowth({ data }) {
  return (
    <ChartCard title="Monthly donations" columns={['Month', 'Donations']}
      rows={data.map((m) => [m.month, formatPaise(m.donations_paise)])}>
      <Frame><LineChart data={data}>{axes}<Line isAnimationActive={false} dataKey="donations_paise" name="Donations" stroke={COLORS[0]} strokeWidth={2} dot={{ r: 4 }} /></LineChart></Frame>
    </ChartCard>
  )
}

export function ClosingBalance({ data }) {
  return (
    <ChartCard title="Month-end fund balance" columns={['Month', 'Balance']}
      rows={data.map((m) => [m.month, formatPaise(m.closing_balance_paise)])}>
      <Frame><AreaChart data={data}>{axes}<Area isAnimationActive={false} dataKey="closing_balance_paise" name="Balance" stroke={COLORS[0]} strokeWidth={2} fill={COLORS[0]} fillOpacity={0.15} dot={{ r: 4 }} /></AreaChart></Frame>
    </ChartCard>
  )
}

export function CategoryDonut({ data }) {
  const slices = data.length > 5
    ? [...data.slice(0, 4), { name: 'Other', amount_paise: data.slice(4).reduce((s, d) => s + d.amount_paise, 0) }]
    : data
  return (
    <ChartCard title="Expenses by category" columns={['Category', 'Amount']}
      rows={data.map((d) => [d.name, formatPaise(d.amount_paise)])}>
      <Frame>
        <PieChart>
          <Pie isAnimationActive={false} data={slices} dataKey="amount_paise" nameKey="name" innerRadius={55} outerRadius={90} stroke="#fff" strokeWidth={2}>
            {slices.map((s, i) => <Cell key={s.name} fill={COLORS[i]} />)}
          </Pie>
          <Tooltip formatter={(v) => formatPaise(v)} />
          <Legend />
        </PieChart>
      </Frame>
    </ChartCard>
  )
}

export function Utilization({ summary, categories }) {
  const total = (type) => categories.filter((c) => c.type === type).reduce((s, c) => s + c.amount_paise, 0)
  const percent = summary.utilization_percent
  return (
    <ChartCard title="Fund utilisation">
      <p className="font-heading text-4xl font-bold text-brand">{percent}%</p>
      <div role="progressbar" aria-label="Funds utilised" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
        className="mt-2 h-3 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {[['Welfare expenditure', total('fund')], ['Administrative expenditure', total('administrative')],
          ['Payment processing fees', total('fee')], ['Remaining funds', summary.available_balance_paise]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3"><dt>{k}</dt><dd className="font-semibold">{formatPaise(v)}</dd></div>
        ))}
      </dl>
    </ChartCard>
  )
}

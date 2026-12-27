import PageHeader from '../../components/common/PageHeader.jsx'
import { usePageMeta } from '../../hooks/usePageMeta.js'

// Drafts only. The organisation must review and approve them before launch.
const PAGES = {
  privacy: ['Privacy Policy', [
    ['What we collect', 'Name, email, optional phone number and message when you donate or contact us.'],
    ['What we publish', 'Donation amounts, dates and purposes. Your name appears only if you choose to show it. Email and phone are never published.'],
    ['Payments', 'Card details, CVV, UPI PINs and banking passwords are handled by the payment provider and not stored by us.'],
    ['Your choices', '[How to ask for access, correction or deletion; retention period; contact person]']]],
  terms: ['Terms and Conditions', [
    ['Use of this website', 'Do not misuse the site or attempt to access areas you are not permitted to use.'],
    ['Information', 'Financial figures come from our records and may differ from bank balances until reconciled.'],
    ['Legal', '[Governing law, jurisdiction and contact details]']]],
  donation: ['Donation and Refund Policy', [
    ['Donations', 'Contributions are voluntary. Restricted-purpose donations are used for that purpose.'],
    ['Refunds', '[When a refund is allowed, how to request one and the time limit]'],
    ['Tax benefit', 'An acknowledgement is not a tax-exemption certificate.']]],
}

export default function Legal({ page }) {
  const [title, sections] = PAGES[page]
  usePageMeta(title)
  return (
    <>
      <PageHeader title={title} />
      <p role="note" className="mt-4 rounded-2xl bg-amber-100 p-4 text-sm">Draft awaiting the organisation’s approval.</p>
      {sections.map(([h, t]) => <section key={h} className="mt-6"><h2 className="font-semibold">{h}</h2><p className="mt-1 max-w-3xl text-sm text-muted">{t}</p></section>)}
    </>
  )
}

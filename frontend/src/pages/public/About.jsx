import PageHeader from '../../components/common/PageHeader.jsx'
import { usePageMeta } from '../../hooks/usePageMeta.js'

// Editable placeholders: replace the bracketed text with approved content.
const SECTIONS = [
  ['Our story', '[How and why the organisation began]'],
  ['Vision', '[The change the organisation hopes to see]'],
  ['Mission', '[What the organisation does to get there]'],
  ['Core values', '[For example: compassion, dignity, accountability]'],
  ['Areas of service', 'Food, education, medical assistance, elderly care, emergency relief and general welfare.'],
  ['Team members', '[Names and roles, published with each person’s consent]'],
  ['Registration details', '[Legal form and registration number, once verified]'],
]

export default function About() {
  usePageMeta('About Us')
  return (
    <>
      <PageHeader title="About" accent="Us" text="Uravugal Uthavum Karangal (உறவுகள் உதவும் கரங்கள்): helping hands of kinship." />
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {SECTIONS.map(([h, t]) => <section key={h} className="card"><h2 className="font-semibold">{h}</h2><p className="mt-2 text-sm text-muted">{t}</p></section>)}
        <section className="rounded-2xl bg-brand p-5 text-white"><h2 className="font-semibold text-lime">Our commitment to transparency</h2>
          <p className="mt-2 text-sm">We publish verified donations and expenses, keep corrections visible in our records, and protect the privacy of donors and beneficiaries.</p></section>
      </div>
    </>
  )
}

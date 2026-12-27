import { useState } from 'react'
import { useForm } from 'react-hook-form'
import PageHeader from '../../components/common/PageHeader.jsx'
import Field from '../../components/forms/Field.jsx'
import { INSTAGRAM_URL } from '../../constants/site.js'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getOrganization, sendContact } from '../../services/api.js'

const need = (label, min, max) => ({
  required: `Enter ${label}`,
  minLength: { value: min, message: `At least ${min} characters` },
  maxLength: { value: max, message: `At most ${max} characters` },
})

export default function Contact() {
  usePageMeta('Contact Us')
  const { data: org } = useApi(getOrganization)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm()
  const [result, setResult] = useState(null)

  const submit = async (values) => {
    setResult(null)
    try {
      const { message } = await sendContact({ ...values, phone: values.phone || null })
      setResult({ ok: true, message })
      reset()
    } catch (error) {
      setResult({ ok: false, message: error.response?.data?.error?.message ?? 'Could not send. Please try again.' })
    }
  }
  const details = [['Address', org?.address], ['Email', org?.email], ['Phone', org?.phone]].filter(([, v]) => v)

  return (
    <>
      <PageHeader title="Contact" accent="Us" text="Questions about donations or our work? Write to us." />
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <form noValidate onSubmit={handleSubmit(submit)} className="card space-y-4">
          <Field label="Name" error={errors.name}><input className="field" autoComplete="name" {...register('name', need('your name', 2, 150))} /></Field>
          <Field label="Email" error={errors.email}><input className="field" type="email" autoComplete="email" {...register('email', { required: 'Enter your email', pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: 'Enter a valid email' } })} /></Field>
          <Field label="Phone number (optional)" error={errors.phone}><input className="field" type="tel" {...register('phone', { maxLength: { value: 20, message: 'At most 20 characters' }, pattern: { value: /^[0-9+\-\s()]*$/, message: 'Digits, spaces, + - ( ) only' } })} /></Field>
          <Field label="Subject" error={errors.subject}><input className="field" {...register('subject', need('a subject', 3, 200))} /></Field>
          <Field label="Message" error={errors.message}><textarea className="field" rows={5} {...register('message', need('a message', 10, 3000))} /></Field>
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register('website')} />
          <button type="submit" className="btn-dark" disabled={isSubmitting}>{isSubmitting ? 'Sending…' : 'Send message'}</button>
          <p role="status" className={`text-sm ${result?.ok ? 'text-brand' : 'text-danger'}`}>{result?.message}</p>
        </form>
        <aside className="card">
          <h2 className="font-semibold">Our details</h2>
          {details.length
            ? <dl className="mt-3 space-y-3 text-sm">{details.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
            : <p className="mt-3 text-sm text-muted">Verified contact details will be published here.</p>}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-3 block text-sm underline">Instagram: @uravugal_uthavum</a>
        </aside>
      </div>
    </>
  )
}

import { useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import Field from '../../components/forms/Field.jsx'
import { MAX_RUPEES, MIN_RUPEES, SUGGESTED_AMOUNTS } from '../../constants/site.js'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getCategories } from '../../services/api.js'
import { formatPaise, toPaise } from '../../utils/money.js'

const validAmount = (v) => {
  const paise = toPaise(v)
  return (paise !== null && paise >= MIN_RUPEES * 100 && paise <= MAX_RUPEES * 100)
    || `Enter an amount from ₹${MIN_RUPEES} to ₹${MAX_RUPEES.toLocaleString('en-IN')}`
}

export default function Donate() {
  usePageMeta('Donate')
  const categories = useApi(getCategories)
  const { register, setValue, control, handleSubmit, formState: { errors, isSubmitSuccessful } } =
    useForm({ defaultValues: { amount: '500', category: '', anonymous: false, showName: false }, mode: 'onTouched' })
  const { amount, category, anonymous } = useWatch({ control })
  const paise = validAmount(amount) === true ? toPaise(amount) : null
  const purpose = categories.data?.find((c) => c.id === category)?.name

  return (
    <>
      <PageHeader title="Make a" accent="Donation" text="Give any amount you choose." />
      <p role="note" className="mt-4 rounded-2xl bg-amber-100 p-4 text-sm">
        <strong>Online payments are not open yet.</strong> You can try the form, but nothing is saved or charged.
      </p>
      <form noValidate onSubmit={handleSubmit(() => {})} className="mt-4 grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card space-y-4">
          <fieldset>
            <legend className="text-sm font-medium">Choose an amount</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTED_AMOUNTS.map((v) => (
                <button key={v} type="button" aria-pressed={amount === String(v)}
                  onClick={() => setValue('amount', String(v), { shouldValidate: true })}
                  className={`btn border ${amount === String(v) ? 'border-brand bg-brand text-white' : 'border-black/15'}`}>
                  ₹{v.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </fieldset>
          <Field label="Custom amount (₹)" error={errors.amount}>
            <input className="field" inputMode="decimal" {...register('amount', { validate: validAmount })} />
          </Field>
          <Field label="Full name" error={errors.name}>
            <input className="field" autoComplete="name" {...register('name', { required: 'Enter your name', maxLength: { value: 150, message: 'Name is too long' } })} />
          </Field>
          <Field label="Email address" error={errors.email}>
            <input className="field" type="email" autoComplete="email" {...register('email', { required: 'Enter your email', pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: 'Enter a valid email' } })} />
          </Field>
          <Field label="Mobile number (optional)" error={errors.phone}>
            <input className="field" type="tel" autoComplete="tel" {...register('phone', { pattern: { value: /^[0-9+\-\s()]{7,20}$/, message: 'Enter a valid number' } })} />
          </Field>
          <Field label="Donation purpose" error={errors.category}>
            <select className="field" {...register('category', { required: 'Choose a purpose' })}>
              <option value="">{categories.loading ? 'Loading…' : 'Select'}</option>
              {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          {categories.error && <p role="alert" className="text-sm text-danger">Purposes could not be loaded. <button type="button" onClick={categories.retry} className="underline">Try again</button></p>}
          <Field label="Message (optional)"><textarea className="field" rows={3} maxLength={500} {...register('message')} /></Field>
          <label className="flex gap-2 text-sm"><input type="checkbox" {...register('anonymous')} /> Donate anonymously</label>
          {!anonymous && <label className="flex gap-2 text-sm"><input type="checkbox" {...register('showName')} /> Show my name in the public donation list</label>}
          <div>
            <label className="flex gap-2 text-sm"><input type="checkbox" {...register('consent', { required: 'Please accept to continue' })} />
              <span>I accept the <Link to="/donation-policy" className="underline">donation terms</Link> and <Link to="/privacy" className="underline">privacy policy</Link></span></label>
            {errors.consent && <p role="alert" className="mt-1 text-xs text-danger">{errors.consent.message}</p>}
          </div>
        </div>
        <aside className="rounded-2xl bg-brand p-5 text-white lg:sticky lg:top-4">
          <h2 className="font-semibold text-lime">Donation summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt>Purpose</dt><dd>{purpose ?? 'Not selected'}</dd></div>
            <div className="flex justify-between gap-3"><dt>Payment methods</dt><dd className="text-right">UPI, card, net banking (planned)</dd></div>
            <div className="flex justify-between gap-3 border-t border-white/20 pt-3 text-lg font-bold"><dt>Total payable</dt><dd>{paise === null ? '—' : formatPaise(paise)}</dd></div>
          </dl>
          <button type="submit" className="btn-lime mt-5 w-full">Check my details</button>
          <p role="status" className="mt-3 text-sm">{isSubmitSuccessful && 'Your details look complete. Payment will open here once it is available.'}</p>
        </aside>
      </form>
    </>
  )
}

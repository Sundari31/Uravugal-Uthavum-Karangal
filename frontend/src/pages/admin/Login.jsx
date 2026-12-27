import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../../components/common/Logo.jsx'
import Field from '../../components/forms/Field.jsx'
import { useNoIndex } from '../../hooks/useNoIndex.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { useAuth } from '../../store/auth.js'

export default function Login() {
  usePageMeta('Admin sign in')
  useNoIndex()
  const [show, setShow] = useState(false)
  const [problem, setProblem] = useState('')
  const signIn = useAuth((s) => s.login)
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  const submit = async (values) => {
    setProblem('')
    try {
      await signIn(values)
      navigate('/admin', { replace: true })
    } catch (error) {
      setProblem(error.response?.data?.error?.message ?? 'Could not reach the server. Please try again.')
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-sm">
        <Logo />
        <h1 className="mt-6 text-2xl font-bold">Admin sign in</h1>
        <form noValidate onSubmit={handleSubmit(submit)} className="mt-4 space-y-4">
          <Field label="Email address" error={errors.email}>
            <input className="field" type="email" autoComplete="username" {...register('email', { required: 'Enter your email' })} />
          </Field>
          <div className="relative">
            <Field label="Password" error={errors.password}>
              <input className="field pr-12" type={show ? 'text' : 'password'} autoComplete="current-password" {...register('password', { required: 'Enter your password' })} />
            </Field>
            <button type="button" className="absolute right-2 top-7 p-2" onClick={() => setShow(!show)} aria-pressed={show} aria-label="Show password">
              {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
          <button type="submit" className="btn-dark w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="mt-4 text-xs text-muted">Forgot your password? Ask the person who manages the server to reset it.</p>
        <Link to="/" className="mt-3 inline-block text-sm underline">Back to the website</Link>
      </div>
    </main>
  )
}

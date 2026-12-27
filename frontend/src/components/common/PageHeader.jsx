export default function PageHeader({ title, accent, text }) {
  return (
    <header className="rounded-3xl bg-brand px-6 py-10 text-white sm:px-10">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{title} <span className="text-lime">{accent}</span></h1>
      {text && <p className="mt-3 max-w-2xl text-sm text-white/80">{text}</p>}
    </header>
  )
}

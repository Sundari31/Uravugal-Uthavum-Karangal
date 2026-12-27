import { HERO_ALT, HERO_IMAGE } from '../../constants/site.js'

/** Approved photograph if configured, otherwise a neutral illustration. */
export default function HeroArt() {
  if (HERO_IMAGE) return <img src={HERO_IMAGE} alt={HERO_ALT} className="h-full w-full rounded-3xl object-cover" />
  return (
    <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of two hands holding up a heart" className="h-full w-full rounded-3xl">
      <rect width="400" height="520" fill="#d9e8ec" />
      <g transform="translate(0 35)">
        <circle cx="200" cy="200" r="150" fill="#d4f56a" />
        <path d="M200 275C105 215 100 150 135 125c28-20 55-5 65 20 10-25 37-40 65-20 35 25 30 90-65 150Z" fill="#0b3b46" />
      </g>
      <path d="M-10 520V400c40-10 75-55 105-80 22-18 45-3 32 22l-25 45 72-35c28-12 40 25 14 38l-58 34c-22 14-30 40-32 96Z" fill="#c98a62" />
      <path d="M410 520V400c-40-10-75-55-105-80-22-18-45-3-32 22l25 45-72-35c-28-12-40 25-14 38l58 34c22 14 30 40 32 96Z" fill="#8d5a3b" />
      <path d="M-10 520v-75l115 25-10 50ZM410 520v-75l-115 25 10 50Z" fill="#0b3b46" />
    </svg>
  )
}

import type { ReactNode } from 'react'
import type { Kind } from './engine/kinds'

type P = { m: string; d: string; l: string }
const red: P = { m: '#d9553b', d: '#a23725', l: '#f2a083' }
const teal: P = { m: '#2c8f8b', d: '#1c625f', l: '#86cfc4' }
const gold: P = { m: '#e2a52a', d: '#a56f14', l: '#f8d987' }
const blue: P = { m: '#4263b0', d: '#2a417c', l: '#9ab3e6' }
const pink: P = { m: '#e58fa0', d: '#b5586d', l: '#f9cdd3' }
const wood: P = { m: '#b9713c', d: '#7e4720', l: '#e0a873' }
const moss: P = { m: '#7a9a45', d: '#51692a', l: '#bcd18c' }

const PAL: Record<Kind, [P, P, P]> = {
  teapot: [teal, red, blue], clock: [red, teal, gold], radio: [wood, teal, red], camera: [wood, blue, red],
  book: [blue, red, moss], lamp: [gold, teal, red], vase: [blue, pink, teal], hat: [wood, moss, blue],
  record: [red, gold, teal], yarn: [pink, gold, moss], key: [gold, gold, gold], bell: [gold, gold, gold],
  cup: [pink, blue, moss], doll: [red, blue, pink],
}
const INK = '#2b2224', PAPER = '#fff4dc', STEEL = '#c9cdd0'

const DRAW: Record<Kind, (p: P) => ReactNode> = {
  teapot: (p) => <>
    <path d="M-30-14Q-60-22-56 6Q-52 22-30 18" fill="none" stroke={p.d} strokeWidth="9" strokeLinecap="round" />
    <path d="M26 8Q42 4 44-18L56-22Q56 22 24 28Z" fill={p.d} />
    <path d="M-36 6C-36-20-20-26 0-26S36-20 36 6C36 28 22 38 0 38S-36 28-36 6Z" fill={p.m} />
    <path d="M-36 6C-36 28-22 38 0 38S36 28 36 6Q20 24-36 6Z" fill={p.d} opacity=".45" />
    <path d="M-22-23Q0-40 22-23Q0-16-22-23Z" fill={p.l} /><circle cy="-36" r="6" fill={p.d} />
    <circle cx="-8" cy="6" r="6" fill={PAPER} /><circle cx="4" cy="1" r="6" fill={PAPER} /><circle cx="3" cy="13" r="6" fill={PAPER} /><circle cx="0" cy="7" r="4" fill="#f0b63a" /></>,
  clock: (p) => <>
    <path d="M-26 34L-34 48M26 34L34 48" stroke={p.d} strokeWidth="9" strokeLinecap="round" />
    <circle cx="-22" cy="-34" r="14" fill={p.l} /><circle cx="22" cy="-34" r="14" fill={p.l} /><path d="M-5-48H5V-32H-5Z" fill={p.d} />
    <circle cx="7" cy="1" r="39" fill={p.d} /><circle cy="4" r="39" fill={p.m} /><circle cy="4" r="29" fill={PAPER} />
    <path d="M0-19V-14M0 22V27M-23 4H-18M18 4H23" stroke={INK} strokeWidth="4" /><path d="M0-10V4L12 12" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
  radio: (p) => <>
    <path d="M24-28L48-42" stroke={STEEL} strokeWidth="5" strokeLinecap="round" />
    <path d="M-52-22L-38-38H50L56-30V22L44 36Z" fill={p.l} /><path d="M42-22L56-34V22L42 38Z" fill={p.d} />
    <rect x="-56" y="-26" width="100" height="64" rx="10" fill={p.m} />
    <rect x="-47" y="-21" width="48" height="44" rx="6" fill={p.l} /><path d="M-41-12H-5M-41-3H-5M-41 6H-5M-41 15H-5" stroke={p.d} strokeWidth="4" />
    <rect x="6" y="-19" width="31" height="16" rx="3" fill={PAPER} /><path d="M24-18V-4" stroke="#d9553b" strokeWidth="3" />
    <circle cx="13" cy="14" r="8" fill={PAPER} /><circle cx="32" cy="14" r="8" fill={PAPER} /></>,
  camera: (p) => <>
    <rect x="-20" y="-37" width="40" height="18" rx="5" fill={STEEL} /><rect x="-44" y="-31" width="16" height="9" rx="3" fill={INK} />
    <path d="M-46-20L-34-32H46L52-24V22L40 34Z" fill="#e6e8e9" /><path d="M38-20L52-28V22L38 35Z" fill="#8f979c" />
    <rect x="-50" y="-22" width="90" height="57" rx="8" fill={STEEL} /><rect x="-50" y="-8" width="90" height="33" fill={p.m} />
    <circle cx="-5" cy="8" r="24" fill={INK} /><circle cx="-5" cy="8" r="16" fill="#56738a" /><path d="M-15 3A12 12 0 0 1-3-4" fill="none" stroke="#dff1fa" strokeWidth="5" strokeLinecap="round" />
    <rect x="22" y="-18" width="12" height="7" rx="2" fill="#f8d987" /></>,
  book: (p) => <>
    <path d="M-38-44L-26-51H40V38L28 50H-38Z" fill={p.d} /><path d="M28-40L38-48V36L28 46Z" fill={PAPER} /><path d="M-34 40H28V46H-34Z" fill={PAPER} />
    <path d="M-39-40Q-39-45-33-45H29V38H-39Z" fill={p.m} /><path d="M-29-45V38" stroke={p.d} strokeWidth="4" />
    <rect x="-20" y="-34" width="40" height="27" rx="3" fill={p.l} /><path d="M-13-25H13M-13-17H4" stroke={p.d} strokeWidth="4" strokeLinecap="round" /><circle cx="0" cy="15" r="9" fill={p.l} /></>,
  lamp: (p) => <>
    <path d="M-15-42Q0-66 15-42" fill="none" stroke={INK} strokeWidth="4" /><rect x="-13" y="-48" width="26" height="10" rx="3" fill={p.d} />
    <path d="M-13-38H13Q30-16 17 12H-17Q-30-16-13-38Z" fill="#d6edf0" /><path d="M0-26Q14-8 7 4Q0 10-7 4Q-14-6 0-26Z" fill="#f39a2d" /><path d="M0-10Q6-2 0 5Q-6-1 0-10Z" fill="#fff0a8" />
    <rect x="-20" y="10" width="40" height="11" rx="3" fill={p.d} /><path d="M-20 21H20L30 47Q30 55 22 55H-22Q-30 55-30 47Z" fill={p.m} /><path d="M-22 30H8" stroke={p.l} strokeWidth="6" strokeLinecap="round" /></>,
  vase: (p) => <>
    <path d="M0-14Q-4-30-16-34M0-14V-40M0-14Q6-26 17-30" fill="none" stroke="#51692a" strokeWidth="5" strokeLinecap="round" />
    <circle cx="-17" cy="-36" r="11" fill="#f2a083" /><circle cx="1" cy="-43" r="11" fill="#f8d987" /><circle cx="19" cy="-32" r="11" fill="#fff" /><circle cx="19" cy="-32" r="4" fill="#e2a52a" /><circle cx="1" cy="-43" r="4" fill="#a56f14" /><circle cx="-17" cy="-36" r="4" fill="#a23725" />
    <path d="M-14-16H14L11-4Q34 8 28 32Q24 53 0 53T-28 32Q-34 8-11-4Z" fill={p.m} /><path d="M-31 20Q0 36 31 20L28 34Q0 48-28 34Z" fill={p.l} /></>,
  hat: (p) => <>
    <ellipse cy="16" rx="57" ry="18" fill={p.d} /><ellipse cy="11" rx="57" ry="17" fill={p.m} /><path d="M-32 9Q-34-36-10-32Q0-24 10-32Q34-36 32 9Q0 22-32 9Z" fill={p.m} />
    <path d="M-33-6Q0 8 33-6L32 9Q0 22-32 9Z" fill={PAPER} /><path d="M-10-32Q0-24 10-32Q4-10 0-8Q-4-10-10-32Z" fill={p.d} opacity=".55" /></>,
  record: (p) => <>
    <circle r="49" fill={INK} /><circle r="40" fill="none" stroke="#5a4b4e" strokeWidth="2.5" /><circle r="31" fill="none" stroke="#5a4b4e" strokeWidth="2.5" />
    <path d="M0 0L-24-40A47 47 0 0 1-6-46Z" fill="#8d7c80" opacity=".6" /><path d="M0 0L24 40A47 47 0 0 1 6 46Z" fill="#8d7c80" opacity=".6" /><circle r="21" fill={p.m} /><path d="M-12-8H12" stroke={p.l} strokeWidth="5" strokeLinecap="round" /><circle r="4.5" fill={PAPER} /></>,
  yarn: (p) => <>
    <path d="M16 32Q34 44 45 32" fill="none" stroke={p.m} strokeWidth="6" strokeLinecap="round" /><circle cy="-1" r="39" fill={p.m} />
    <path d="M-34-16Q-4-40 28-26M-38-2Q-4-28 37-10M-36 12Q0-14 38 5M-28 26Q0 0 34 18" fill="none" stroke={p.d} strokeWidth="4.5" strokeLinecap="round" /><path d="M-26-26Q8 0 10 36M-12-36Q22-8 24 28" fill="none" stroke={p.l} strokeWidth="4.5" strokeLinecap="round" /></>,
  key: (p) => <>
    <path d="M-6-8H6V52H-6Z" fill={p.m} /><path d="M6 24H23V34H6ZM6 41H19V51H6Z" fill={p.d} /><path fillRule="evenodd" d="M0-55A24 24 0 1 1 0-7A24 24 0 1 1 0-55ZM0-42A11 11 0 1 0 0-20A11 11 0 1 0 0-42Z" fill={p.m} /><rect x="-12" y="-9" width="24" height="9" rx="3" fill={p.d} /><path d="M-16-37Q-12-46-4-48" fill="none" stroke={p.l} strokeWidth="5" strokeLinecap="round" /></>,
  bell: (p) => <>
    <circle cy="-38" r="9" fill="none" stroke={p.d} strokeWidth="6" /><circle cy="38" r="10" fill={p.d} /><path d="M0-32C24-32 25-6 28 14Q31 24 40 30V36H-40V30Q-31 24-28 14C-25-6-24-32 0-32Z" fill={p.m} /><path d="M-40 28H40V37H-40Z" fill={p.d} /><path d="M-14-16Q-18-4-19 12" stroke={p.l} strokeWidth="7" strokeLinecap="round" fill="none" /></>,
  cup: (p) => <>
    <ellipse cy="27" rx="45" ry="8" fill={p.l} /><path d="M26-12Q46-14 42 4Q38 16 20 14" fill="none" stroke={p.d} strokeWidth="8" /><path d="M-34-24H30Q30 26-2 26T-34-24Z" fill={PAPER} /><path d="M-33-10H29L27 1H-31Z" fill={p.m} /><ellipse cx="-2" cy="-24" rx="32" ry="9" fill={p.d} /><ellipse cx="-2" cy="-23" rx="26" ry="6" fill="#a5602c" /></>,
  doll: (p) => <>
    <path d="M-20-4H20Q32 18 28 46Q26 54 0 54T-28 46Q-32 18-20-4Z" fill={p.m} /><path d="M-8 0L0 14L8 0Z" fill={PAPER} /><path d="M-29 24H29V35H-29Z" fill={p.d} />
    <circle cy="-28" r="26" fill={INK} /><path d="M-19-26Q0-36 19-26Q20-5 0-5T-19-26Z" fill="#fbdcb8" /><circle cx="-7" cy="-19" r="2.6" fill={INK} /><circle cx="7" cy="-19" r="2.6" fill={INK} /><path d="M-4-12Q0-9 4-12" fill="none" stroke="#a23725" strokeWidth="2.5" strokeLinecap="round" /><circle cx="17" cy="-46" r="7" fill={p.l} /></>,
}

/** Hình cắt giấy: bóng, viền giấy sáng để tách món khi chồng nhau, rồi tới hình màu. */
export function Shape({ kind, variant = 0 }: { kind: Kind; variant?: number }) {
  const art = DRAW[kind](PAL[kind][variant])
  return <><g className="cast" transform="translate(4 7)">{art}</g><g className="edge">{art}</g><g>{art}</g></>
}

export const Icon = ({ kind, variant }: { kind: Kind; variant?: number }) =>
  <svg viewBox="-66 -66 132 132" aria-hidden="true"><Shape kind={kind} variant={variant} /></svg>

import type { Kind } from './engine/kinds'

/** Mọi hình của game, đóng thẳng vào một file nên mất mạng vẫn chơi được. */
const files = import.meta.glob<string>(['./art/*.webp', '!./art/css-*.webp', '!./art/ui-nut-*.webp', '!./art/ui-khung-*.webp', '!./art/ui-tron-*.webp', '!./art/ui-khay.webp'], { eager: true, import: 'default', query: '?inline' })
export const pic = (name: string) => files[`./art/${name}.webp`]
export const SPRITES = new Proxy({} as Record<Kind, string>, { get: (_, k) => pic(String(k)) })
export const ROOMS = (art: string) => pic(`phong-${art}`)
export const THUMBS = (art: string) => pic(`thumb-${art}`)

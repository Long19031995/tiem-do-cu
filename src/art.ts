import type { Kind } from './engine/kinds'
import type { Room } from './engine/room'

/** Mọi hình của game, đóng thẳng vào một file nên mất mạng vẫn chơi được. */
const files = import.meta.glob<string>('./art/*.webp', { eager: true, import: 'default', query: '?inline' })
export const pic = (name: string) => files[`./art/${name}.webp`]
export const SPRITES = new Proxy({} as Record<Kind, string>, { get: (_, k) => pic(String(k)) })
export const ROOMS: Record<Room['art'], string> = { bep: pic('phong-bep'), khach: pic('phong-khach'), ngu: pic('phong-ngu') }
export const THUMBS: Record<Room['art'], string> = { bep: pic('thumb-bep'), khach: pic('thumb-khach'), ngu: pic('thumb-ngu') }

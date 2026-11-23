import { createRandom, shuffled } from '../../core/random.ts'

/** Pour chaque emplacement du prénom : l'index de la tuile posée, ou null. */
export type Slots = (number | null)[]

export interface MysteryTile {
  index: number
  letter: string
}

/**
 * Tuiles mélangées de façon stable (même graine, même ordre),
 * en évitant de tomber par hasard sur le prénom déjà dans l'ordre.
 */
export function shuffleTiles(letters: string, seed: string): MysteryTile[] {
  const tiles = [...letters].map((letter, index) => ({ index, letter }))
  const random = createRandom(seed)
  for (let attempt = 0; attempt < 20; attempt++) {
    const result = shuffled(tiles, random)
    if (result.map((t) => t.letter).join('') !== letters) return result
  }
  return tiles
}

export const emptySlots = (length: number): Slots => Array.from({ length }, () => null)

export function isSlotCorrect(slots: Slots, tiles: MysteryTile[], expected: string, slot: number): boolean {
  const tileIndex = slots[slot]
  return tileIndex != null && tiles.find((t) => t.index === tileIndex)?.letter === expected[slot]
}

/** Pose la tuile dans le premier emplacement libre. */
export function placeTile(slots: Slots, tileIndex: number): Slots {
  const free = slots.indexOf(null)
  if (free === -1 || slots.includes(tileIndex)) return slots
  return slots.map((value, i) => (i === free ? tileIndex : value))
}

/** Retire la tuile d'un emplacement, sauf si elle est déjà bien placée. */
export function removeTile(slots: Slots, tiles: MysteryTile[], expected: string, slot: number): Slots {
  if (isSlotCorrect(slots, tiles, expected, slot)) return slots
  return slots.map((value, i) => (i === slot ? null : value))
}

export function isMysterySolved(slots: Slots, tiles: MysteryTile[], expected: string): boolean {
  return slots.every((_, i) => isSlotCorrect(slots, tiles, expected, i))
}

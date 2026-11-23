import { describe, expect, it } from 'vitest'
import { emptySlots, isMysterySolved, isSlotCorrect, placeTile, removeTile, shuffleTiles } from './mysteryState.ts'

describe('mysteryState', () => {
  const expected = 'MAXIME'
  const tiles = shuffleTiles(expected, 'seed')

  it('mélange les lettres sans donner directement la réponse', () => {
    expect(tiles.map((t) => t.letter).join('')).not.toBe(expected)
    expect(tiles.map((t) => t.letter).sort()).toEqual([...expected].sort())
  })

  it('considère juste une lettre identique même si ce n’est pas la même tuile (deux M)', () => {
    const secondM = tiles.find((t) => t.letter === 'M' && t.index === 4)!
    const slots = placeTile(emptySlots(6), secondM.index)
    expect(isSlotCorrect(slots, tiles, expected, 0)).toBe(true)
  })

  it('ne retire pas une lettre bien placée', () => {
    const m = tiles.find((t) => t.letter === 'M')!
    const x = tiles.find((t) => t.letter === 'X')!
    let slots = placeTile(placeTile(emptySlots(6), m.index), x.index)
    slots = removeTile(slots, tiles, expected, 0)
    expect(slots[0]).toBe(m.index)
    slots = removeTile(slots, tiles, expected, 1)
    expect(slots[1]).toBeNull()
  })

  it('détecte le prénom reconstitué', () => {
    const slots = [...expected].reduce((acc, letter) => {
      const tile = tiles.find((t) => t.letter === letter && !acc.includes(t.index))!
      return placeTile(acc, tile.index)
    }, emptySlots(6))
    expect(isMysterySolved(slots, tiles, expected)).toBe(true)
  })
})

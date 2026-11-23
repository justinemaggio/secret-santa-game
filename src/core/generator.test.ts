import { describe, expect, it } from 'vitest'
import words from '../../data/words.json'
import { generatePuzzle, lettersMissingFromBank, rareLetters, type BankWord } from './generator.ts'
import { toGridLetters, toNameSegments } from './text.ts'
import type { Puzzle } from './types.ts'

const bank: BankWord[] = words.map((w) => ({ answer: toGridLetters(w.answer), clue: w.clue }))

function generate(name: string, seed = 'test') {
  return generatePuzzle(bank, { display: name, segments: toNameSegments(name) }, seed)
}

/** Reconstruit la grille lettre par lettre et échoue si deux mots se contredisent. */
function letterGrid(puzzle: Puzzle): Map<string, string> {
  const grid = new Map<string, string>()
  for (const word of puzzle.words) {
    ;[...word.answer].forEach((letter, i) => {
      const row = word.row + (word.direction === 'down' ? i : 0)
      const col = word.col + (word.direction === 'across' ? i : 0)
      const key = `${row},${col}`
      const existing = grid.get(key)
      if (existing && existing !== letter) throw new Error(`Conflit en ${key}`)
      grid.set(key, letter)
    })
  }
  return grid
}

describe('generatePuzzle', () => {
  it.each(['Maxime', 'Jean Pascal', 'Nicolas B', 'Anne-Sophie', 'Zoé'])('cache « %s » dans une grille de 10 mots', (name) => {
    const puzzle = generate(name)
    expect(puzzle).not.toBeNull()
    expect(puzzle!.words).toHaveLength(10)
    const grid = letterGrid(puzzle!)

    for (const key of grid.keys()) {
      const [row, col] = key.split(',').map(Number) as [number, number]
      expect(row).toBeGreaterThanOrEqual(0)
      expect(row).toBeLessThan(puzzle!.height)
      expect(col).toBeGreaterThanOrEqual(0)
      expect(col).toBeLessThan(puzzle!.width)
    }

    const highlighted = puzzle!.highlights.map(({ row, col }) => grid.get(`${row},${col}`))
    expect(highlighted.join('')).toBe(toNameSegments(name).join(''))
    expect(new Set(puzzle!.highlights.map(({ row, col }) => `${row},${col}`)).size).toBe(puzzle!.highlights.length)
  })

  it('est déterministe pour une même graine', () => {
    expect(generate('Maxime', 'a')).toEqual(generate('Maxime', 'a'))
  })

  it('numérote les mots de gauche à droite puis de haut en bas', () => {
    const puzzle = generate('Maxime')!
    const starts = [...new Map(puzzle.words.map((w) => [w.number, w])).values()].sort((a, b) => a.number - b.number)
    for (let i = 1; i < starts.length; i++) {
      const previous = starts[i - 1]!
      const current = starts[i]!
      expect(previous.row < current.row || (previous.row === current.row && previous.col < current.col)).toBe(true)
    }
  })

  it('repère les lettres présentes dans moins de 2 mots', () => {
    const tiny: BankWord[] = [
      { answer: 'SAPIN', clue: '' },
      { answer: 'SKI', clue: '' },
    ]
    expect(rareLetters(tiny, 'SKIX')).toEqual(new Map([['K', ['SKI']], ['X', []]]))
  })

  it('la banque de mots a au moins 2 mots pour chaque lettre des prénoms à trouver', async () => {
    const { default: players } = await import('../../data/players.json')
    const letters = players.flatMap((p) => toNameSegments(p.santa).join('').split(''))
    expect(rareLetters(bank, letters)).toEqual(new Map())
  })

  it('échoue si une lettre est absente de la banque', () => {
    const tiny: BankWord[] = [{ answer: 'SAPIN', clue: '' }]
    expect(lettersMissingFromBank(tiny, ['XAVIER'])).toEqual(['X', 'V', 'E', 'R'])
    expect(generatePuzzle(tiny, { display: 'Xavier', segments: ['XAVIER'] }, 'x')).toBeNull()
  })
})

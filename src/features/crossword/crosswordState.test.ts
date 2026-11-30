import { describe, expect, it } from 'vitest'
import type { Puzzle } from '../../core/types.ts'
import {
  activeWordId,
  crosswordReducer,
  hintsLeft,
  initialState,
  solvedWordIds,
  totalHintsUsed,
  type CrosswordState,
} from './crosswordState.ts'
import { buildModel } from './model.ts'

/**
 *   S A P I N . .
 *   . . . . O . .
 *   . . . . E . .
 *   . . . . L U I
 */
const puzzle: Puzzle = {
  signature: 'test',
  width: 7,
  height: 4,
  highlights: [],
  mystery: { display: 'Léon', segments: ['LEON'] },
  // Volontairement dans le désordre (horizontaux d'abord) : la navigation doit suivre les numéros.
  words: [
    { id: '1-across', number: 1, direction: 'across', row: 0, col: 0, answer: 'SAPIN', clue: 'Arbre' },
    { id: '3-across', number: 3, direction: 'across', row: 3, col: 4, answer: 'LUI', clue: 'Pronom' },
    { id: '2-down', number: 2, direction: 'down', row: 0, col: 4, answer: 'NOEL', clue: 'Fête' },
  ],
}
const model = buildModel(puzzle)
const reduce = (state: CrosswordState, ...actions: Parameters<typeof crosswordReducer>[2][]) =>
  actions.reduce((s, action) => crosswordReducer(model, s, action), state)
const type = (word: string) => [...word].map((letter) => ({ type: 'type-letter' as const, letter }))

describe('crosswordReducer', () => {
  it('commence sur la première case du premier mot', () => {
    expect(initialState(model).cursor).toEqual({ cellKey: '0,0', direction: 'across' })
  })

  it('avance de case en case puis passe au mot suivant une fois le mot trouvé', () => {
    const state = reduce(initialState(model), ...type('SAPIN'))
    expect(solvedWordIds(model, state.entries)).toEqual(new Set(['1-across']))
    expect(state.cursor).toEqual({ cellKey: '0,4', direction: 'down' })
  })

  it('saute les cases verrouillées par un mot déjà trouvé', () => {
    let state = reduce(initialState(model), ...type('SAPIN'))
    // On revient sur le N (verrouillé) : la saisie doit commencer à la case suivante.
    state = reduce(state, { type: 'select-cell', cellKey: '0,4' })
    expect(activeWordId(model, state.cursor)).toBe('2-down')
    state = reduce(state, ...type('OEL'))
    expect(solvedWordIds(model, state.entries).size).toBe(2)
  })

  it('ignore la fin de mot déjà en place retapée après une validation automatique', () => {
    // LUI trouvé : le L de NOEL est déjà là, NOE suffit à valider NOEL.
    let state = reduce(initialState(model), { type: 'select-word', wordId: '3-across' }, ...type('LUI'))
    state = reduce(state, { type: 'select-word', wordId: '2-down' }, ...type('NOE'))
    expect(solvedWordIds(model, state.entries).has('2-down')).toBe(true)
    expect(state.cursor).toEqual({ cellKey: '0,0', direction: 'across' })
    // Le L retapé dans la foulée ne doit pas atterrir dans SAPIN.
    state = reduce(state, ...type('L'))
    expect(state.entries['0,0']).toBeUndefined()
    state = reduce(state, ...type('SAPI'))
    expect(solvedWordIds(model, state.entries).size).toBe(3)
  })

  it("n'ignore pas une lettre différente de la fin de mot déjà en place", () => {
    let state = reduce(initialState(model), { type: 'select-word', wordId: '3-across' }, ...type('LUI'))
    state = reduce(state, { type: 'select-word', wordId: '2-down' }, ...type('NOE'), ...type('S'))
    expect(state.entries['0,0']).toBe('S')
  })

  it('retaper la lettre déjà présente dans un croisement la valide sans décaler la saisie', () => {
    let state = reduce(initialState(model), ...type('SAPIN'))
    state = reduce(state, { type: 'select-cell', cellKey: '0,4' }, ...type('NOEL'))
    expect(state.entries['3,3']).toBeUndefined()
    expect(solvedWordIds(model, state.entries).size).toBe(2)
  })

  it('signale un mot complet mais faux, puis un mot juste', () => {
    let state = reduce(initialState(model), ...type('SAPIM'))
    expect(state.feedback).toEqual({ seq: 1, solved: [], wrong: ['1-across'], suggestHint: false })
    expect(state.cursor.cellKey).toBe('0,4')
    state = reduce(state, ...type('N'))
    expect(state.feedback).toEqual({ seq: 2, solved: ['1-across'], wrong: [], suggestHint: false })
  })

  it("place toujours le curseur sur la première lettre du mot touché", () => {
    const state = reduce(initialState(model), { type: 'select-cell', cellKey: '2,4' })
    expect(state.cursor).toEqual({ cellKey: '0,4', direction: 'down' })
  })

  it("bascule sur l'autre mot en touchant un croisement du mot en cours", () => {
    let state = reduce(initialState(model), { type: 'select-cell', cellKey: '0,4' })
    expect(activeWordId(model, state.cursor)).toBe('2-down')
    state = reduce(state, { type: 'select-cell', cellKey: '0,4' })
    expect(activeWordId(model, state.cursor)).toBe('1-across')
  })

  it('parcourt les définitions dans l’ordre des numéros, quel que soit le sens', () => {
    let state = initialState(model)
    const visited = [model.wordById.get(activeWordId(model, state.cursor))!.number]
    for (let i = 0; i < 3; i++) {
      state = reduce(state, { type: 'step-word', delta: 1 })
      visited.push(model.wordById.get(activeWordId(model, state.cursor))!.number)
    }
    expect(visited).toEqual([1, 2, 3, 1])
  })

  it("efface la case courante, puis recule d'une case", () => {
    let state = reduce(initialState(model), ...type('SA'))
    expect(state.cursor.cellKey).toBe('0,2')
    state = reduce(state, { type: 'erase' })
    expect(state.entries).toEqual({ '0,0': 'S' })
    expect(state.cursor.cellKey).toBe('0,1')
  })

  it('ne modifie pas une lettre verrouillée en effaçant', () => {
    let state = reduce(initialState(model), ...type('SAPIN'))
    state = reduce(state, { type: 'erase' })
    expect(state.entries['0,4']).toBe('N')
  })

  it('recommence avec une grille vide, sans indice utilisé', () => {
    let state = reduce(initialState(model), { type: 'hint', random: 0 }, ...type('APIN'))
    state = reduce(state, { type: 'reset' })
    expect(state).toEqual(initialState(model))
  })

  describe('indices', () => {
    const hint = (random = 0) => ({ type: 'hint' as const, random })

    it('révèle une lettre du mot actif, verrouillée et non effaçable', () => {
      let state = reduce(initialState(model), hint(0))
      expect(state.entries).toEqual({ '0,0': 'S' })
      expect(state.hints.cells).toEqual(['0,0'])
      expect(state.cursor.cellKey).toBe('0,1')
      state = reduce(state, { type: 'erase' }, { type: 'erase' })
      expect(state.entries['0,0']).toBe('S')
    })

    it('ne révèle pas une lettre déjà juste et remplace une lettre fausse', () => {
      const state = reduce(initialState(model), ...type('SXPI'), hint(0))
      expect(state.entries['0,1']).toBe('A')
    })

    it('limite à 2 indices par mot, 1 pour les mots de 3 lettres', () => {
      let state = reduce(initialState(model), hint(0), hint(0), hint(0))
      expect(state.hints.usedByWord['1-across']).toBe(2)
      expect(hintsLeft(model, state.hints, '1-across')).toBe(0)

      state = reduce(state, { type: 'select-word', wordId: '3-across' }, hint(0.5), hint(0.5))
      expect(state.hints.usedByWord['3-across']).toBe(1)
      expect(totalHintsUsed(state.hints)).toBe(3)
    })

    it('compte les erreurs par mot, et repart de zéro après un indice', () => {
      let state = reduce(initialState(model), ...type('SAPIM'))
      state = reduce(state, { type: 'erase' }, ...type('X'))
      expect(state.wrongAttempts['1-across']).toBe(2)
      expect(state.feedback?.suggestHint).toBe(true)
      state = reduce(state, hint(0))
      expect(state.wrongAttempts['1-across']).toBe(0)
    })

    it("célèbre le mot si l'indice le complète", () => {
      const state = reduce(initialState(model), ...type('SAPI'), hint(0))
      expect(state.feedback?.solved).toEqual(['1-across'])
      expect(activeWordId(model, state.cursor)).toBe('2-down')
    })
  })
})

import { describe, expect, it } from 'vitest'
import { slugify, toGridLetters, toNameSegments } from './text.ts'

describe('text', () => {
  it('normalise les réponses en lettres de grille', () => {
    expect(toGridLetters('Cheminée')).toBe('CHEMINEE')
    expect(toGridLetters('Vœux')).toBe('VOEUX')
    expect(toGridLetters('Foie gras')).toBe('FOIEGRAS')
    expect(toGridLetters("Pain d'épices")).toBe('PAINDEPICES')
  })

  it('découpe les prénoms composés', () => {
    expect(toNameSegments('Jean-Luc')).toEqual(['JEAN', 'LUC'])
    expect(toNameSegments('Jean Pascal')).toEqual(['JEAN', 'PASCAL'])
    expect(toNameSegments('Nicolas B')).toEqual(['NICOLAS', 'B'])
    expect(toNameSegments('Zoé')).toEqual(['ZOE'])
  })

  it('permet une recherche de prénom avec ou sans accents', () => {
    const matches = (name: string, query: string) => slugify(name).includes(slugify(query))
    expect(matches('Sébastien', 'seb')).toBe(true)
    expect(matches('Sebastien', 'séb')).toBe(true)
    expect(matches('Maëlle', 'MAEL')).toBe(true)
    expect(matches('Théo D', 'theo d')).toBe(true)
  })

  it('crée des identifiants lisibles', () => {
    expect(slugify('Jean-Luc D.')).toBe('jean-luc-d')
    expect(slugify('Hélène')).toBe('helene')
  })
})

/**
 * Ramène un texte à des lettres A-Z majuscules, sans accents ni séparateurs.
 * « Cheminée » → « CHEMINEE », « Vœux » → « VOEUX », « Jean-Luc » → « JEANLUC ».
 */
export function toGridLetters(input: string): string {
  return input
    .toUpperCase()
    .replaceAll('Œ', 'OE')
    .replaceAll('Æ', 'AE')
    .normalize('NFD')
    .replace(/[^A-Z]/g, '')
}

/** Découpe un prénom composé en segments de lettres : « Jean-Luc » → ["JEAN", "LUC"]. */
export function toNameSegments(name: string): string[] {
  return name
    .split(/[^\p{L}]+/u)
    .map(toGridLetters)
    .filter((segment) => segment.length > 0)
}

/** Identifiant stable et lisible pour une URL ou un nom de fichier : « Jean-Luc D. » → « jean-luc-d ». */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Lit data/words.json et data/players.json, les valide, puis génère une grille par joueur
 * dans src/generated/. Échoue avec un message explicite si une donnée est invalide
 * ou si un prénom ne peut pas être caché dans une grille.
 *
 *   npm run generate            (ne fait rien si les données n'ont pas changé)
 *   npm run generate -- --force
 */
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { generatePuzzle, lettersMissingFromBank, rareLetters, type BankWord } from '../src/core/generator.ts'
import { slugify, toGridLetters, toNameSegments } from '../src/core/text.ts'
import type { PlayerSummary, Puzzle } from '../src/core/types.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUTPUT_DIR = path.join(ROOT, 'src/generated')
const PUZZLES_DIR = path.join(OUTPUT_DIR, 'puzzles')
const CACHE_FILE = path.join(OUTPUT_DIR, '.inputs-hash')
const MAX_ANSWER_LENGTH = 12
/** Fichiers dont dépend la génération : si aucun ne change, on ne régénère pas. */
const INPUT_FILES = ['data/words.json', 'data/players.json', 'src/core/generator.ts', 'src/core/text.ts', 'src/core/random.ts']

const wordsSchema = z.array(
  z.object({
    answer: z
      .string()
      .regex(/^\p{L}+$/u, 'Un seul mot, sans espace, apostrophe ni tiret')
      .refine((answer) => {
        const length = toGridLetters(answer).length
        return length >= 2 && length <= MAX_ANSWER_LENGTH
      }, `La réponse doit faire entre 2 et ${MAX_ANSWER_LENGTH} lettres`),
    clue: z.string().trim().min(3, 'Définition trop courte'),
  }),
)

const playersSchema = z.array(
  z.object({
    name: z.string().trim().min(1),
    santa: z.string().refine((santa) => toNameSegments(santa).length > 0, 'Prénom du père Noël vide'),
    /** Facultatif : à préciser seulement si deux joueurs ont le même nom. */
    id: z.string().optional(),
  }),
)

async function readJson<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  const raw: unknown = JSON.parse(await readFile(path.join(ROOT, file), 'utf8'))
  const result = schema.safeParse(raw)
  if (!result.success) {
    const details = result.error.issues.map((issue) => `  - [${issue.path.join('.')}] ${issue.message}`).join('\n')
    throw new Error(`${file} est invalide :\n${details}`)
  }
  return result.data
}

function findDuplicates(values: string[]): string[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))]
}

async function inputsHash(): Promise<string> {
  const hash = createHash('sha256')
  for (const file of INPUT_FILES) hash.update(await readFile(path.join(ROOT, file)))
  return hash.digest('hex')
}

async function isUpToDate(hash: string): Promise<boolean> {
  try {
    return (await readFile(CACHE_FILE, 'utf8')) === hash
  } catch {
    return false
  }
}

async function main() {
  const hash = await inputsHash()
  if (!process.argv.includes('--force') && (await isUpToDate(hash))) {
    console.log('✔ Grilles déjà à jour')
    return
  }

  const words = await readJson('data/words.json', wordsSchema)
  const players = await readJson('data/players.json', playersSchema)

  const bank: BankWord[] = words.map((w) => ({ answer: toGridLetters(w.answer), clue: w.clue.trim() }))
  const duplicateAnswers = findDuplicates(bank.map((w) => w.answer))
  if (duplicateAnswers.length > 0) throw new Error(`Réponses en double dans words.json : ${duplicateAnswers.join(', ')}`)

  const withIds = players.map((p) => ({ ...p, id: p.id ?? slugify(p.name) }))
  const duplicateIds = findDuplicates(withIds.map((p) => p.id))
  if (duplicateIds.length > 0) {
    throw new Error(`Joueurs en double : ${duplicateIds.join(', ')}. Ajoutez un champ "id" unique pour les distinguer.`)
  }

  const puzzles = new Map<string, Puzzle>()
  // Avertissement (non bloquant) : une lettre de prénom présente dans un seul mot de la banque.
  const santaLetters = withIds.flatMap((p) => toNameSegments(p.santa).join('').split(''))
  for (const [letter, words] of rareLetters(bank, santaLetters)) {
    if (words.length === 0) continue // Cas bloquant, signalé plus bas pour chaque joueur concerné.
    console.warn(`⚠ La lettre ${letter} n'apparaît que dans ${words.join(', ')} : ajoutez un autre mot qui la contient.`)
  }

  const failures: string[] = []
  const started = performance.now()

  for (const player of withIds) {
    const segments = toNameSegments(player.santa)
    const puzzle = generatePuzzle(bank, { display: player.santa.trim(), segments }, `${player.id}:${segments.join('')}`)

    if (!puzzle) {
      const missing = lettersMissingFromBank(bank, segments)
      failures.push(
        `  - ${player.name} → ${player.santa} : ` +
          (missing.length > 0
            ? `aucun mot ne contient la lettre ${missing.join(', ')}. Ajoutez-en dans words.json.`
            : 'impossible de placer toutes les lettres. Ajoutez des mots contenant ces lettres.'),
      )
      continue
    }

    puzzles.set(player.id, puzzle)
  }

  // En cas d'échec on n'écrit rien : les grilles précédentes restent utilisables.
  if (failures.length > 0) throw new Error(`Grilles impossibles à générer :\n${failures.join('\n')}`)

  // On remplace les fichiers un par un (sans supprimer le dossier) pour que le serveur de dev les voie changer.
  await mkdir(PUZZLES_DIR, { recursive: true })
  for (const file of await readdir(PUZZLES_DIR)) {
    if (!puzzles.has(path.basename(file, '.json'))) await rm(path.join(PUZZLES_DIR, file))
  }
  for (const [id, puzzle] of puzzles) {
    await writeFile(path.join(PUZZLES_DIR, `${id}.json`), JSON.stringify(puzzle))
  }

  const summaries: PlayerSummary[] = withIds
    .map(({ id, name }) => ({ id, name: name.trim() }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  await writeFile(path.join(OUTPUT_DIR, 'players.json'), JSON.stringify(summaries, null, 2))
  await writeFile(CACHE_FILE, hash)

  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  console.log(`✔ ${withIds.length} grilles générées à partir de ${bank.length} mots (${seconds} s)`)
}

main().catch((error: unknown) => {
  console.error(`✘ ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})

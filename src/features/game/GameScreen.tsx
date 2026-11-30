import { useEffect, useMemo, useReducer, useState } from 'react'
import type { PlayerSummary, Puzzle } from '../../core/types.ts'
import { Snowfall } from '../../ui/Snowfall.tsx'
import { Toast } from '../../ui/Toast.tsx'
import { useToast } from '../../ui/useToast.ts'
import { ClueBar } from '../crossword/ClueBar.tsx'
import { CrosswordGrid } from '../crossword/CrosswordGrid.tsx'
import {
  activeWordId,
  crosswordReducer,
  hintsLeft,
  initialState,
  lockedCells,
  maxHints,
  solvedCells as cellsOfSolvedWords,
  solvedWordIds,
  totalHintsUsed,
  wrongCells,
  type CrosswordAction,
  type WordFeedback,
} from '../crossword/crosswordState.ts'
import { Keyboard } from '../crossword/Keyboard.tsx'
import { buildModel, cellKey } from '../crossword/model.ts'
import { Goldfish } from '../intro/Goldfish.tsx'
import { MysteryPanel } from '../mystery/MysteryPanel.tsx'
import { emptySlots, isMysterySolved, placeTile, removeTile, shuffleTiles } from '../mystery/mysteryState.ts'
import styles from './GameScreen.module.css'
import { loadProgress, saveProgress } from './progress.ts'

interface GameScreenProps {
  player: PlayerSummary
  puzzle: Puzzle
  onChangePlayer: () => void
}

export function GameScreen({ player, puzzle, onChangePlayer }: GameScreenProps) {
  const model = useMemo(() => buildModel(puzzle), [puzzle])
  const expected = puzzle.mystery.segments.join('')
  const tiles = useMemo(() => shuffleTiles(expected, puzzle.signature), [expected, puzzle.signature])
  const [saved] = useState(() => loadProgress(player.id, puzzle))

  const [state, dispatch] = useReducer(
    (current: ReturnType<typeof initialState>, action: CrosswordAction) => crosswordReducer(model, current, action),
    saved ?? undefined,
    (progress) => initialState(model, progress),
  )
  const [slots, setSlots] = useState(() => saved?.slots ?? emptySlots(expected.length))

  useEffect(() => {
    saveProgress(player.id, puzzle, { entries: state.entries, hints: state.hints, slots })
  }, [player.id, puzzle, state.entries, state.hints, slots])

  const solvedWords = useMemo(() => solvedWordIds(model, state.entries), [model, state.entries])
  const solvedCells = useMemo(() => cellsOfSolvedWords(model, solvedWords), [model, solvedWords])
  const locked = useMemo(() => lockedCells(model, state), [model, state])
  const wrong = useMemo(() => wrongCells(model, state.entries, locked), [model, state.entries, locked])
  const hintedCells = useMemo(() => new Set(state.hints.cells), [state.hints.cells])
  const gridComplete = solvedWords.size === model.words.length
  const mysterySolved = gridComplete && isMysterySolved(slots, tiles, expected)

  const activeWord = model.wordById.get(activeWordId(model, state.cursor))!
  const activeCells = useMemo(() => new Set(model.cellsOfWord.get(activeWord.id)), [model, activeWord.id])
  const revealed = useMemo(() => (gridComplete ? puzzle.highlights.map(cellKey) : []), [gridComplete, puzzle])

  const toast = useToast()
  const activeSolved = solvedWords.has(activeWord.id)
  const activeHintsMax = maxHints(model, activeWord.id)
  const activeHintsLeft = hintsLeft(model, state.hints, activeWord.id)

  // Après 2 erreurs sur le même mot, on met le bouton Indice en avant (s'il en reste).
  const suggestHint = !activeSolved && activeHintsLeft > 0 && (state.wrongAttempts[activeWord.id] ?? 0) >= 2

  const { feedback } = state
  const showToast = toast.show
  useEffect(() => {
    if (feedback?.suggestHint) showToast('Bloqué ? Essaie un indice 💡')
  }, [feedback, showToast])

  const requestHint = () => {
    if (activeSolved) return toast.show('Ce mot est déjà trouvé ✓')
    if (activeHintsLeft <= 0) return toast.show('On te voit, petit filou 👀')
    dispatch({ type: 'hint', random: Math.random() })
    if (activeHintsLeft === 1) toast.show('C’était ton dernier indice pour ce mot !')
  }

  // Proposé dès le premier mot trouvé (avec confirmation) ; sinon la partie reste sauvegardée.
  const restart = () => {
    if (!window.confirm('Recommencer la grille depuis le début ?')) return
    dispatch({ type: 'reset' })
    setSlots(emptySlots(expected.length))
  }

  usePhysicalKeyboard(dispatch, !gridComplete)
  useVibration(state.feedback)

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <h1 className={styles.title}>
            <span aria-hidden>★ </span>Mots croisés de Noël
          </h1>
          <span
            key={solvedWords.size}
            className={`${styles.progress} ${solvedWords.size > 0 ? styles.bump : ''}`}
            aria-label={`${solvedWords.size} mots trouvés sur ${model.words.length}`}>
            {solvedWords.size}/{model.words.length}
          </span>
        </div>
        <div className={styles.headerRow}>
          <p className={styles.player}>
            Tu joues en tant que <strong>{player.name}</strong>
            <span className={styles.separator} aria-hidden>
              ·
            </span>
            <button type="button" className={styles.change} onClick={onChangePlayer}>
              Changer
            </button>
          </p>
          {solvedWords.size > 0 && (
            <button type="button" className={styles.restart} onClick={restart}>
              Recommencer
            </button>
          )}
        </div>
      </header>

      <CrosswordGrid
        model={model}
        entries={state.entries}
        cursorKey={gridComplete ? undefined : state.cursor.cellKey}
        activeCells={gridComplete ? undefined : activeCells}
        solvedCells={solvedCells}
        hintedCells={hintedCells}
        wrongCells={wrong}
        feedback={state.feedback}
        revealed={revealed}
        onSelectCell={(key) => dispatch({ type: 'select-cell', cellKey: key })}
        above={
          mysterySolved && (
            // Maurice, fil rouge de l'histoire, revient pour la fin… sans grand souvenir.
            <div className={styles.maurice}>
              <Goldfish className={styles.fish} />
              <p className={styles.speech}>
                {puzzle.mystery.display}&nbsp;?
                <br />
                Jamais entendu parler...
              </p>
            </div>
          )
        }
      />

      {gridComplete ? (
        <MysteryPanel
          display={puzzle.mystery.display}
          segments={puzzle.mystery.segments}
          tiles={tiles}
          slots={slots}
          solved={mysterySolved}
          hintsUsed={totalHintsUsed(state.hints)}
          onPlace={(tileIndex) => setSlots((current) => placeTile(current, tileIndex))}
          onRemove={(slot) => setSlots((current) => removeTile(current, tiles, expected, slot))}
        />
      ) : (
        <footer className={styles.footer}>
          <Toast message={toast.message} />
          <ClueBar
            word={activeWord}
            solved={activeSolved}
            onPrevious={() => dispatch({ type: 'step-word', delta: -1 })}
            onNext={() => dispatch({ type: 'step-word', delta: 1 })}
          />
          <Keyboard
            hintsLeft={activeSolved ? 0 : activeHintsLeft}
            hintsMax={activeHintsMax}
            hintUnavailable={activeSolved || activeHintsLeft <= 0}
            highlightHint={suggestHint}
            onHint={requestHint}
            onLetter={(letter) => dispatch({ type: 'type-letter', letter })}
            onErase={() => dispatch({ type: 'erase' })}
          />
        </footer>
      )}

      {mysterySolved && <Snowfall />}
    </div>
  )
}

/** Petite vibration (téléphones Android) : courte si le mot est juste, double s'il est faux. */
function useVibration(feedback: WordFeedback | null) {
  useEffect(() => {
    if (!feedback) return
    navigator.vibrate?.(feedback.wrong.length > 0 ? [70, 50, 70] : 40)
  }, [feedback])
}

/** Permet aussi de jouer avec un vrai clavier (ordinateur). */
function usePhysicalKeyboard(dispatch: (action: CrosswordAction) => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (/^[a-z]$/i.test(event.key)) {
        dispatch({ type: 'type-letter', letter: event.key.toUpperCase() })
      } else if (event.key === 'Backspace') {
        dispatch({ type: 'erase' })
      } else if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        dispatch({ type: 'step-word', delta: event.shiftKey ? -1 : 1 })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch, enabled])
}

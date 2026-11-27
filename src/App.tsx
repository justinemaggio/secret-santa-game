import { Suspense, use, useState } from 'react'
import type { PlayerSummary } from './core/types.ts'
import { loadPuzzle, PLAYERS } from './data/puzzles.ts'
import { GameScreen } from './features/game/GameScreen.tsx'
import { IntroScreen } from './features/intro/IntroScreen.tsx'
import { PlayerSelect } from './features/player-select/PlayerSelect.tsx'
import { WelcomeScreen } from './features/welcome/WelcomeScreen.tsx'
import { readStorage, writeStorage } from './lib/storage.ts'

const PLAYER_KEY = 'player'

/** Accueil → petit film d'intro → choix du joueur / jeu. */
type Stage = 'welcome' | 'intro' | 'play'

function storedPlayer(): PlayerSummary | null {
  const id = readStorage(PLAYER_KEY)
  return PLAYERS.find((player) => player.id === id) ?? null
}

export function App() {
  const [stage, setStage] = useState<Stage>('welcome')
  const [player, setPlayer] = useState(storedPlayer)

  const choosePlayer = (next: PlayerSummary | null) => {
    writeStorage(PLAYER_KEY, next?.id ?? null)
    setPlayer(next)
  }

  if (stage === 'welcome') return <WelcomeScreen onStart={() => setStage('intro')} />
  if (stage === 'intro') return <IntroScreen onDone={() => setStage('play')} />

  return (
    <>
      {player ? (
        <Suspense fallback={<p className="loading">Préparation de ta grille…</p>}>
          <PuzzleGame key={player.id} player={player} onChangePlayer={() => choosePlayer(null)} />
        </Suspense>
      ) : (
        <PlayerSelect players={PLAYERS} onSelect={choosePlayer} onBack={() => setStage('welcome')} />
      )}
      {/* Sortie du fondu au noir qui termine le film d'intro. */}
      <div className="fade-from-black" aria-hidden />
    </>
  )
}

function PuzzleGame({ player, onChangePlayer }: { player: PlayerSummary; onChangePlayer: () => void }) {
  const puzzle = use(loadPuzzle(player.id))
  return <GameScreen player={player} puzzle={puzzle} onChangePlayer={onChangePlayer} />
}

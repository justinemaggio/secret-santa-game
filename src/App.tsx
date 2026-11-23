import { Suspense, use, useState } from 'react'
import type { PlayerSummary } from './core/types.ts'
import { loadPuzzle, PLAYERS } from './data/puzzles.ts'
import { GameScreen } from './features/game/GameScreen.tsx'
import { PlayerSelect } from './features/player-select/PlayerSelect.tsx'
import { readStorage, writeStorage } from './lib/storage.ts'

const PLAYER_KEY = 'player'

function storedPlayer(): PlayerSummary | null {
  const id = readStorage(PLAYER_KEY)
  return PLAYERS.find((player) => player.id === id) ?? null
}

export function App() {
  const [player, setPlayer] = useState(storedPlayer)

  const choosePlayer = (next: PlayerSummary | null) => {
    writeStorage(PLAYER_KEY, next?.id ?? null)
    setPlayer(next)
  }

  if (!player) return <PlayerSelect players={PLAYERS} onSelect={choosePlayer} />

  return (
    <Suspense fallback={<p className="loading">Préparation de ta grille…</p>}>
      <PuzzleGame key={player.id} player={player} onChangePlayer={() => choosePlayer(null)} />
    </Suspense>
  )
}

function PuzzleGame({ player, onChangePlayer }: { player: PlayerSummary; onChangePlayer: () => void }) {
  const puzzle = use(loadPuzzle(player.id))
  return <GameScreen player={player} puzzle={puzzle} onChangePlayer={onChangePlayer} />
}

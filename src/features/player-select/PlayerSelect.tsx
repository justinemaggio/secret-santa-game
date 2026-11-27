import { useDeferredValue, useMemo, useState } from 'react'
import { slugify } from '../../core/text.ts'
import type { PlayerSummary } from '../../core/types.ts'
import styles from './PlayerSelect.module.css'

interface PlayerSelectProps {
  players: PlayerSummary[]
  onSelect: (player: PlayerSummary) => void
  /** Retour à la toute première page (Maurice et son bonnet). */
  onBack: () => void
}

interface PlayerGroup {
  initial: string
  players: PlayerSummary[]
}

/** Regroupe les joueurs (déjà triés) par initiale, comme les contacts du téléphone. */
function groupByInitial(players: PlayerSummary[]): PlayerGroup[] {
  const groups = new Map<string, PlayerSummary[]>()
  for (const player of players) {
    const initial = slugify(player.name).charAt(0).toUpperCase() || '#'
    groups.set(initial, [...(groups.get(initial) ?? []), player])
  }
  return [...groups].map(([initial, members]) => ({ initial, players: members }))
}

export function PlayerSelect({ players, onSelect, onBack }: PlayerSelectProps) {
  const [query, setQuery] = useState('')
  const deferredQuery = slugify(useDeferredValue(query))
  const groups = useMemo(
    () => groupByInitial(players.filter((player) => slugify(player.name).includes(deferredQuery))),
    [players, deferredQuery],
  )

  return (
    <main className={styles.screen}>
      <header className={styles.banner}>
        <button type="button" className={styles.back} onClick={onBack}>
          ‹ Accueil
        </button>
        <span className={styles.star} aria-hidden>
          ★
        </span>
        <h1 className={styles.title}>Les mots croisés de Noël</h1>
        <p className={styles.subtitle}>Retrouve le prénom de ton père Noël secret !</p>
      </header>

      <section className={styles.content}>
        <ol className={styles.rules}>
          <li>Remplis la grille grâce aux définitions de Noël.</li>
          <li>Les lettres du prénom mystère se révèlent à la fin.</li>
          <li>Remets-les dans l'ordre pour découvrir qui t'a gâté !</li>
        </ol>

        <h2 className={styles.question}>Qui es-tu ?</h2>
      </section>

      <div className={styles.searchBar}>
        <input
          className={styles.search}
          type="search"
          placeholder="🔍 Cherche ton prénom…"
          aria-label="Cherche ton prénom"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          enterKeyHint="search"
        />
      </div>

      <section className={styles.content} aria-label="Liste des joueurs">
        {groups.map((group) => (
          <div key={group.initial} className={styles.group}>
            <h3 className={styles.initial}>{group.initial}</h3>
            <ul className={styles.list}>
              {group.players.map((player) => (
                <li key={player.id}>
                  <button type="button" className={styles.player} onClick={() => onSelect(player)}>
                    {player.name}
                    <span aria-hidden>›</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {groups.length === 0 && <p className={styles.empty}>Aucun joueur ne correspond à « {query} ».</p>}
      </section>
    </main>
  )
}

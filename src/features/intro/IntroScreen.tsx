import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createRandom } from '../../core/random.ts'
import { ChristmasTree, Garland, Gifts, Goldfish, Seaweed } from './Goldfish.tsx'
import styles from './IntroScreen.module.css'

/** Trajets de Maurice : chacun part de là où le précédent s'est arrêté (voir le CSS). */
type FishMove = 'enter' | 'toTree' | 'lap' | 'center' | 'idle'

interface Scene {
  title: string
  /** Mis en valeur à la suite du titre (le nom du restaurant). */
  highlight?: string
  text?: string
  move: FishMove
  /** Ce que pense Maurice, et quand la bulle apparaît (ms après le début de la scène). */
  bubble?: { text: string; delay: number }
  /** Durée de l'animation de la scène, en ms (remplissage de sa barre de progression). */
  duration: number
}

/** L'histoire : modifier les textes ici. */
const SCENES: Scene[] = [
  { title: 'Voici Maurice.', text: 'Poisson rouge. Grand amateur de Noël.', move: 'enter', duration: 4200 },
  {
    title: 'Maurice adore sa maison…',
    text: '…surtout quand elle est décorée pour les fêtes.',
    move: 'toTree',
    bubble: { text: 'Oh ! Un sapin !', delay: 2300 },
    duration: 5000,
  },
  {
    title: 'Trois secondes plus tard…',
    text: 'Un petit tour, et tout est oublié.',
    move: 'lap',
    bubble: { text: 'Oh ! Un sapin !', delay: 4300 },
    duration: 7000,
  },
  {
    title: 'Au restaurant',
    highlight: 'Le Poisson Rouge',
    text: "pas question d'avoir une mémoire de… de quoi, déjà ?",
    move: 'center',
    duration: 5200,
  },
  {
    title: "Septembre Mauve, c'est fini…",
    text: "…mais l'entraînement des neurones, lui, continue !",
    move: 'idle',
    bubble: { text: 'Septembre quoi ?', delay: 1800 },
    duration: 5200,
  },
  {
    title: 'Prêt·e à faire travailler ta mémoire ?',
    text: 'Un petit défi t’attend pour démasquer ton père Noël secret.',
    move: 'idle',
    bubble: { text: 'On se connaît ?', delay: 1800 },
    duration: 5600,
  },
]

/** Neige marine dorée qui descend doucement, tirée une fois pour toutes. */
const random = createRandom('neige-marine')
const FLAKES = Array.from({ length: 40 }, () => ({
  left: random() * 100,
  size: 1.5 + random() * 2.5,
  duration: 10 + random() * 10,
  delay: -random() * 20,
  drift: (random() - 0.5) * 40,
}))

/** Quelques bulles discrètes qui remontent. */
const BUBBLES = Array.from({ length: 10 }, () => ({
  left: random() * 100,
  size: 4 + random() * 8,
  duration: 7 + random() * 6,
  delay: -random() * 12,
}))

/** Au-delà de cet appui (ms), c'est une pause et non un toucher. */
const HOLD_DELAY = 220
/** Toucher dans ce tiers gauche de l'écran : scène précédente ; ailleurs : suivante (comme Instagram). */
const BACK_ZONE = 1 / 3

interface IntroScreenProps {
  onDone: () => void
}

/**
 * Petit film d'introduction, entre l'accueil et le choix du joueur, façon story Instagram :
 * chaque scène se joue seule puis attend un toucher (droite : suivante, gauche : précédente,
 * appui long : pause). Se termine par un fondu au noir.
 */
export function IntroScreen({ onDone }: IntroScreenProps) {
  const [index, setIndex] = useState(0)
  /** Incrémenté à chaque changement de scène, pour rejouer les animations même sur place. */
  const [play, setPlay] = useState(0)
  const [paused, setPaused] = useState(false)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  const ended = index >= SCENES.length

  const goTo = (next: number) => {
    setIndex(Math.max(0, Math.min(next, SCENES.length)))
    setPlay((current) => current + 1)
  }

  // Clavier : flèches pour naviguer.
  useEffect(() => {
    if (ended) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') goTo(index + 1)
      if (event.key === 'ArrowLeft') goTo(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  const onPointerDown = (event: PointerEvent) => {
    if (ended || !event.isPrimary) return
    held.current = false
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => {
      held.current = true
      setPaused(true)
    }, HOLD_DELAY)
  }

  const onPointerUp = (event: PointerEvent) => {
    if (ended || !event.isPrimary) return
    clearTimeout(holdTimer.current)
    if (held.current) {
      held.current = false
      setPaused(false)
      return
    }
    const back = event.clientX < event.currentTarget.getBoundingClientRect().width * BACK_ZONE
    goTo(back ? index - 1 : index + 1)
  }

  const cancelHold = () => {
    clearTimeout(holdTimer.current)
    held.current = false
    setPaused(false)
  }

  // Après la dernière scène, on garde la dernière image pendant le fondu au noir.
  const shownIndex = Math.min(index, SCENES.length - 1)
  const shown = SCENES[shownIndex]!
  const sceneKey = `${shownIndex}-${play}`

  return (
    <main
      className={`${styles.screen} ${paused ? styles.paused : ''}`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className={styles.glow} aria-hidden />

      <div className={styles.particles} aria-hidden>
        {FLAKES.map((flake, i) => (
          <span
            key={i}
            className={styles.flake}
            style={
              {
                left: `${flake.left}%`,
                '--size': `${flake.size}px`,
                '--drift': `${flake.drift}px`,
                animationDuration: `${flake.duration}s`,
                animationDelay: `${flake.delay}s`,
              } as CSSProperties
            }
          />
        ))}
        {BUBBLES.map((bubble, i) => (
          <span
            key={`b${i}`}
            className={styles.bubble}
            style={
              {
                left: `${bubble.left}%`,
                '--size': `${bubble.size}px`,
                animationDuration: `${bubble.duration}s`,
                animationDelay: `${bubble.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <Garland className={styles.garland} />

      <div className={styles.sand} aria-hidden />
      <Seaweed className={styles.seaweed} />
      <Gifts className={styles.gifts} />
      <ChristmasTree className={styles.tree} />

      <div key={`fish-${sceneKey}`} className={`${styles.fish} ${styles[shown.move]}`}>
        <Goldfish className={styles.fishBody} />
        {shown.bubble && (
          <p className={styles.thought} style={{ animationDelay: `${shown.bubble.delay}ms` }}>
            {shown.bubble.text}
          </p>
        )}
      </div>

      <section key={`caption-${sceneKey}`} className={styles.caption} aria-live="polite">
        <span className={styles.divider} aria-hidden>
          ✦
        </span>
        <h1 className={styles.title}>
          {shown.title}
          {shown.highlight && <strong className={styles.highlight}>{shown.highlight}</strong>}
        </h1>
        {shown.text && <p className={styles.text}>{shown.text}</p>}
      </section>

      <div className={styles.vignette} aria-hidden />

      {/* Barres de progression des scènes, comme les stories. */}
      <div className={styles.progress} aria-hidden>
        {SCENES.map((scene, i) => (
          <span key={i} className={styles.segment}>
            <span
              key={i === shownIndex ? sceneKey : 'static'}
              className={i < index ? styles.done : i === index ? styles.current : undefined}
              style={i === index ? ({ '--duration': `${scene.duration}ms` } as CSSProperties) : undefined}
            />
          </span>
        ))}
      </div>

      {/* Une fois la scène jouée, une petite flèche invite à toucher pour continuer. */}
      {!ended && (
        <span key={`next-${sceneKey}`} className={styles.next} style={{ animationDelay: `${shown.duration}ms` }} aria-hidden>
          ›
        </span>
      )}

      {!ended && (
        <button
          type="button"
          className={styles.skip}
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          onClick={() => goTo(SCENES.length)}
        >
          Passer ›
        </button>
      )}
      {ended && <div className={styles.fadeOut} onAnimationEnd={onDone} aria-hidden />}
    </main>
  )
}

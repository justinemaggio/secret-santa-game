import { useEffect, useState, type CSSProperties } from 'react'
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
  /** Durée de la scène, en ms. */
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

interface IntroScreenProps {
  onDone: () => void
}

/** Petit film d'introduction, entre l'accueil et le choix du joueur. Se termine par un fondu au noir. */
export function IntroScreen({ onDone }: IntroScreenProps) {
  const [index, setIndex] = useState(0)
  const scene = SCENES[index]
  const ended = scene === undefined

  useEffect(() => {
    if (!scene) return
    const timer = setTimeout(() => setIndex((current) => current + 1), scene.duration)
    return () => clearTimeout(timer)
  }, [scene])

  // Après la dernière scène, on garde la dernière image pendant le fondu au noir.
  const shownIndex = Math.min(index, SCENES.length - 1)
  const shown = SCENES[shownIndex]!

  return (
    <main className={styles.screen}>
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

      <div className={`${styles.fish} ${styles[shown.move]}`}>
        <Goldfish className={styles.fishBody} />
        {shown.bubble && (
          <p key={shownIndex} className={styles.thought} style={{ animationDelay: `${shown.bubble.delay}ms` }}>
            {shown.bubble.text}
          </p>
        )}
      </div>

      <section
        key={shownIndex}
        className={styles.caption}
        style={{ '--duration': `${shown.duration}ms` } as CSSProperties}
        aria-live="polite"
      >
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
      {!ended && (
        <button type="button" className={styles.skip} onClick={() => setIndex(SCENES.length)}>
          Passer ›
        </button>
      )}
      {ended && <div className={styles.fadeOut} onAnimationEnd={onDone} aria-hidden />}
    </main>
  )
}

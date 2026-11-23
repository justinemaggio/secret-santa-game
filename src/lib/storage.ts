/**
 * Accès au localStorage tolérant aux erreurs (navigation privée, stockage bloqué) :
 * le jeu doit rester jouable même si rien ne peut être sauvegardé.
 */
const PREFIX = 'secret-santa-2026:'

export function readStorage(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Sauvegarde impossible : on continue sans.
  }
}

import { useCallback, useEffect, useState } from 'react'

export interface ToastMessage {
  id: number
  text: string
}

const DURATION_MS = 2600

/** Message temporaire : `show` l'affiche (et relance l'animation s'il est déjà visible). */
export function useToast() {
  const [message, setMessage] = useState<ToastMessage | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), DURATION_MS)
    return () => clearTimeout(timer)
  }, [message])

  const show = useCallback((text: string) => setMessage((current) => ({ id: (current?.id ?? 0) + 1, text })), [])
  return { message, show }
}

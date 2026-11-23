import styles from './Toast.module.css'
import type { ToastMessage } from './useToast.ts'

export function Toast({ message }: { message: ToastMessage | null }) {
  return (
    <div className={styles.region} role="status" aria-live="polite">
      {message && (
        <p key={message.id} className={styles.toast}>
          {message.text}
        </p>
      )}
    </div>
  )
}

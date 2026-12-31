import { useEffect, useState } from 'react'

/**
 * warning:
 * There may be multiple events triggering simultaneously, which could result in the text being outdated clipboard content.
 * However, since this situation is quite rare, we avoid introducing complex handling logic.
 */
export function useClipboardText() {
  const [text, setText] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function checkClipboardWhenVisible() {
      if (document.visibilityState !== 'visible') {
        return
      }
      if (!navigator.clipboard?.readText) {
        return
      }
      try {
        const clipboardText = await navigator.clipboard.readText()
        if (!active) {
          return
        }
        setText(clipboardText)
      } catch {
        // Clipboard access may be denied by browser permissions or an insecure context.
      }
    }

    checkClipboardWhenVisible()

    window.addEventListener('focus', checkClipboardWhenVisible)
    document.addEventListener('visibilitychange', checkClipboardWhenVisible)

    return () => {
      active = false
      window.removeEventListener('focus', checkClipboardWhenVisible)
      document.removeEventListener('visibilitychange', checkClipboardWhenVisible)
    }
  }, [])

  return [text, setText] as const
}

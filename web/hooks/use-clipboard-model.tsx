import { useEffect, useRef, useState } from 'react'
import { isLikelyModel } from '../utils/model'
import { readSettings } from '../utils/settings'

export function useClipboardModel() {
  const lastSuggestedModel = useRef<string | null>(null)
  const [suggestedModel, setSuggestedModel] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let checking = false

    async function checkClipboard() {
      if (checking || !navigator.clipboard?.readText) {
        return
      }

      checking = true
      try {
        const candidate = (await navigator.clipboard.readText()).trim()
        if (
          !active ||
          !isLikelyModel(candidate) ||
          candidate.toLowerCase() === readSettings().model.trim().toLowerCase() ||
          candidate === lastSuggestedModel.current
        ) {
          return
        }

        lastSuggestedModel.current = candidate
        setSuggestedModel(candidate)
      } catch {
        // Clipboard access may be denied by browser permissions or an insecure context.
      } finally {
        checking = false
      }
    }

    function checkWhenVisible() {
      if (document.visibilityState === 'visible') {
        void checkClipboard()
      }
    }

    void checkClipboard()
    window.addEventListener('focus', checkWhenVisible)
    document.addEventListener('visibilitychange', checkWhenVisible)
    return () => {
      active = false
      window.removeEventListener('focus', checkWhenVisible)
      document.removeEventListener('visibilitychange', checkWhenVisible)
    }
  }, [])

  return {
    suggestedModel,
    setSuggestedModel,
  }
}

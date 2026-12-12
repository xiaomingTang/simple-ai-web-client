import { useEffect, useState } from 'react'

const HEALTH_CHECK_INTERVAL = 10_000

export function useBackendHealth(): boolean {
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let interval: number | undefined
    let controller: AbortController | undefined

    async function checkHealth() {
      controller?.abort()
      const requestController = new AbortController()
      controller = requestController
      try {
        const response = await fetch('/api/health', {
          cache: 'no-store',
          signal: requestController.signal,
        })
        setUnavailable(!response.ok)
      } catch {
        if (!requestController.signal.aborted) {
          setUnavailable(true)
        }
      }
    }

    function stopPolling() {
      if (interval !== undefined) {
        window.clearInterval(interval)
        interval = undefined
      }
      controller?.abort()
    }

    function startPolling() {
      stopPolling()
      if (document.visibilityState !== 'visible') {
        return
      }
      void checkHealth()
      interval = window.setInterval(() => {
        void checkHealth()
      }, HEALTH_CHECK_INTERVAL)
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        startPolling()
      } else {
        stopPolling()
      }
    }

    startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      stopPolling()
    }
  }, [])

  return unavailable
}

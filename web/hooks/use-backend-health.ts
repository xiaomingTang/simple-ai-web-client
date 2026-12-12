import { useEffect, useState } from 'react'

const HEALTH_CHECK_INTERVAL = 5_000
const HEALTH_CHECK_TIMEOUT = 1_000

export function useBackendHealth(): boolean {
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let interval: number | undefined
    let controller: AbortController | undefined

    async function checkHealth() {
      controller?.abort()
      const requestController = new AbortController()
      controller = requestController
      let timedOut = false
      const timeout = window.setTimeout(() => {
        timedOut = true
        requestController.abort()
      }, HEALTH_CHECK_TIMEOUT)
      try {
        const response = await fetch('/api/health', {
          cache: 'no-store',
          signal: requestController.signal,
        })
        setUnavailable(!response.ok)
      } catch {
        if (timedOut || !requestController.signal.aborted) {
          setUnavailable(true)
        }
      } finally {
        window.clearTimeout(timeout)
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

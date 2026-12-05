import { useEffect, useRef, useState } from 'react'

const TIMEOUT = 1000

export function useCopy() {
  const [isCopy, setIsCopy] = useState(false)
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timeout.current)
    }
  }, [])

  async function copy(content: string) {
    await navigator.clipboard.writeText(content)
    if (!mounted.current) {
      return
    }
    clearTimeout(timeout.current)
    setIsCopy(true)
    timeout.current = setTimeout(() => setIsCopy(false), TIMEOUT)
  }

  return { copy, isCopy }
}

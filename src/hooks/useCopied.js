import { useCallback, useEffect, useRef, useState } from 'react'

export function useCopied(resetMs = 2000) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const copy = useCallback(async (text) => {
    if (!text) return false
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return false
    }
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), resetMs)
    return true
  }, [resetMs])

  const resetCopied = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setCopied(false)
  }, [])

  return { copied, copy, resetCopied }
}

export default useCopied

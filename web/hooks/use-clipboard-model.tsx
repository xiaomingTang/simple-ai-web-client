import { useEffect, useState } from 'react'
import { isLikelyModel } from '../utils/model'
import { useClipboardText } from './useClipboardText'

export function useClipboardModel() {
  const clipboardText = useClipboardText()[0]?.trim() ?? ''
  const [suggestedModel, setSuggestedModel] = useState<string | null>(() =>
    clipboardText && isLikelyModel(clipboardText) ? clipboardText : null,
  )

  useEffect(() => {
    if (clipboardText && isLikelyModel(clipboardText)) {
      setSuggestedModel(clipboardText)
    } else {
      setSuggestedModel(null)
    }
  }, [clipboardText])

  return {
    suggestedModel,
    setSuggestedModel,
  }
}

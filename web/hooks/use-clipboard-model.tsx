import { useEffect, useRef } from 'react'
import toast, { type Toast } from 'react-hot-toast'
import { isLikelyModel } from '../utils/model'
import { readSettings, saveSettings } from '../utils/settings'

function NotifyModel({ candidate, toastItem }: { candidate: string; toastItem: Toast }) {
  const handleApply = () => {
    try {
      const settings = readSettings()
      if (candidate.toLowerCase() !== settings.model.trim().toLowerCase()) {
        saveSettings({ ...settings, model: candidate })
        toast.success(`已切换到 ${candidate}`)
      } else {
        toast('当前正在使用该模型，无需切换')
      }
      toast.dismiss(toastItem.id)
    } catch {
      toast.error('应用模型失败，请检查浏览器本地存储是否可用。')
    }
  }

  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1">
        是否应用模型 <strong>{candidate}</strong>
      </span>
      <button
        className="shrink-0 rounded px-2 py-1 font-medium text-blue-700 hover:bg-blue-50"
        type="button"
        onClick={handleApply}
      >
        应用
      </button>
    </div>
  )
}

export function useClipboardModel() {
  const lastSuggestedModel = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    let checking = false
    let toastId: string | null = null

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
        if (toastId) {
          toast.dismiss(toastId)
        }
        toastId = toast((toastItem) => <NotifyModel candidate={candidate} toastItem={toastItem} />)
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
      if (toastId) {
        toast.dismiss(toastId)
      }
    }
  }, [])
}

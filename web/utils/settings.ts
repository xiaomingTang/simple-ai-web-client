import toast from 'react-hot-toast'

export type Settings = {
  apiKey: string
  model: string
}

const storageKey = 'ai-chat-settings'
const defaultSettings: Settings = { apiKey: '', model: 'deepseek/deepseek-v4-flash' }

export function readSettings(): Settings {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored === null) {
      return defaultSettings
    }

    const value: unknown = JSON.parse(stored)
    if (
      typeof value !== 'object' ||
      value === null ||
      !('apiKey' in value) ||
      typeof value.apiKey !== 'string' ||
      !('model' in value) ||
      typeof value.model !== 'string'
    ) {
      throw new Error('本地设置格式不正确。')
    }
    return { apiKey: value.apiKey, model: value.model }
  } catch {
    toast.error('读取设置失败，已返回默认设置。')
    return defaultSettings
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(storageKey, JSON.stringify(settings))
}

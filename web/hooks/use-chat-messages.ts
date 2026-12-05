import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { streamRequest } from '../api/stream-request'
import { openSettingsDialog } from '../components/settings-dialog'
import { readSettings } from '../utils/settings'

type Role = 'user' | 'assistant'
export type Message = { id: number; role: Role; content: string }

const initMessages: Message[] = [{ id: 0, role: 'assistant', content: '跟我聊聊吧' }]

export function useChatMessages() {
  const [messages, setMessages] = useState<Message[]>(initMessages)
  const [sending, setSending] = useState(false)
  const nextId = useRef(0)

  async function sendMessage(content: string) {
    const userMessage = { id: nextId.current++, role: 'user' as const, content }
    const assistantId = nextId.current++
    const nextMessages = [...messages, userMessage]

    try {
      let settings = readSettings()
      if (!settings.apiKey.trim() || !settings.model.trim()) {
        toast.error('请先在设置中填写 API Key 和 AI 模型。')
        await openSettingsDialog(readSettings())
        settings = readSettings()
        if (!settings.apiKey.trim() || !settings.model.trim()) {
          throw new Error('读取不到 API Key 或 AI 模型')
        }
      }
      const { apiKey, model } = settings

      setMessages([...nextMessages, { id: assistantId, role: 'assistant', content: '思考中…' }])
      setSending(true)
      let assistantContent = ''
      const response = streamRequest('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages, apiKey, model }),
      })
      for await (const data of response) {
        if (data === '[DONE]') {
          continue
        }
        const chunk = JSON.parse(data) as { content?: string; error?: string }
        if (chunk.error) {
          throw new Error(chunk.error)
        }
        assistantContent += chunk.content || ''
        setMessages([
          ...nextMessages,
          { id: assistantId, role: 'assistant', content: assistantContent },
        ])
      }
      if (!assistantContent) {
        throw new Error('AI 没有返回内容。')
      }
    } catch (error) {
      setMessages([
        ...nextMessages,
        {
          id: assistantId,
          role: 'assistant',
          content: error instanceof Error ? error.message : '请求失败',
        },
      ])
    } finally {
      setSending(false)
    }
  }

  function editMessage(index: number) {
    if (sending) {
      return
    }
    const message = messages[index]
    if (!message) {
      return
    }
    setMessages(messages.slice(0, index))
    return message.content
  }

  return { messages, sending, sendMessage, editMessage }
}

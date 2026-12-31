import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { streamRequest } from '../api/stream-request'
import { openSettingsDialog } from '../components/settings-dialog'
import { readSettings } from '../utils/settings'

type Role = 'user' | 'assistant' | 'system'
export type Message = { id: number; role: Role; content: string }

const initMessages: Message[] = [{ id: 0, role: 'system', content: '跟我聊聊吧' }]

export function useChatMessages() {
  const [messages, setMessages] = useState<Message[]>(initMessages)
  const [sending, setSending] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null)
  const nextId = useRef(1)
  const activeRequest = useRef<AbortController | null>(null)

  async function sendMessage(content: string, onStart: () => void) {
    if (activeRequest.current) {
      return
    }
    if (editingMessageId !== null) {
      const editingIndex = messages.findIndex((message) => message.id === editingMessageId)
      const editingMessage = messages[editingIndex]
      if (!editingMessage) {
        return
      }
      if (editingMessage.role === 'system') {
        setMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === editingMessageId ? { ...message, content } : message,
          ),
        )
        setEditingMessageId(null)
        onStart()
        return
      }
      const editedMessages = [...messages.slice(0, editingIndex), { ...editingMessage, content }]
      await generateResponse(editedMessages, onStart)
      return
    }
    const userMessage = { id: nextId.current++, role: 'user' as const, content }
    await generateResponse([...messages, userMessage], onStart)
  }

  async function retryMessage(index: number) {
    if (activeRequest.current || messages[index]?.role !== 'assistant' || index === 0) {
      return
    }
    await generateResponse(messages.slice(0, index))
  }

  async function generateResponse(nextMessages: Message[], onStart?: () => void) {
    const controller = new AbortController()
    activeRequest.current = controller
    const assistantId = nextId.current++
    let assistantContent = ''
    let started = false

    try {
      let settings = readSettings()
      if (!settings.apiKey.trim() || !settings.model.trim()) {
        toast.error('请先在设置中填写 API Key 和 AI 模型。')
        await openSettingsDialog(settings)
        settings = readSettings()
        if (!settings.apiKey.trim() || !settings.model.trim()) {
          toast.error('未发送请求，请先填写 API Key 和 AI 模型。')
          return
        }
      }
      const { apiKey, model } = settings

      started = true
      setSending(true)
      setEditingMessageId(null)
      setMessages([...nextMessages, { id: assistantId, role: 'assistant', content: '' }])
      onStart?.()

      const response = streamRequest('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.filter((message) => message.content),
          apiKey,
          model,
        }),
        signal: controller.signal,
      })
      for await (const data of response) {
        if (controller.signal.aborted) {
          break
        }
        if (data === '[DONE]') {
          continue
        }
        const chunk = JSON.parse(data) as { content?: string; error?: string }
        if (chunk.error) {
          throw new Error(chunk.error)
        }
        if (!chunk.content) {
          continue
        }
        assistantContent += chunk.content
        setMessages([
          ...nextMessages,
          { id: assistantId, role: 'assistant', content: assistantContent },
        ])
      }
      if (!controller.signal.aborted && !assistantContent) {
        throw new Error('AI 没有返回内容。')
      }
    } catch (error) {
      if (!started) {
        console.error('准备请求失败', error)
        toast.error(error instanceof Error ? error.message : '准备请求失败')
      } else if (!controller.signal.aborted) {
        setMessages([
          ...nextMessages,
          {
            id: assistantId,
            role: 'assistant',
            content: error instanceof Error ? error.message : '请求失败',
          },
        ])
      }
    } finally {
      activeRequest.current = null
      if (started) {
        setSending(false)
      }
    }
  }

  function stopMessage() {
    activeRequest.current?.abort()
  }

  function editMessage(index: number) {
    if (activeRequest.current) {
      return
    }
    const message = messages[index]
    if (!message) {
      return
    }
    setEditingMessageId(message.id)
    return message.content
  }

  function cancelEdit() {
    if (editingMessageId === null) {
      return false
    }
    setEditingMessageId(null)
    return true
  }

  function setSystemPrompt(content: string) {
    if (activeRequest.current || !content.trim()) {
      return
    }
    setMessages((currentMessages) =>
      currentMessages.map((message, index) =>
        index === 0 && message.role === 'system' ? { ...message, content } : message,
      ),
    )
    setEditingMessageId(null)
  }

  return {
    messages,
    sending,
    editingMessageId,
    sendMessage,
    retryMessage,
    stopMessage,
    editMessage,
    cancelEdit,
    setSystemPrompt,
  }
}

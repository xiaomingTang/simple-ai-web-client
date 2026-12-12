import { SettingsIcon, Square, WifiOff } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useBackendHealth } from '../hooks/use-backend-health'
import { useChatMessages } from '../hooks/use-chat-messages'
import { useClipboardModel } from '../hooks/use-clipboard-model'
import { cn } from '../utils/cn'
import { isInputShortcut } from '../utils/keyboard'
import { readSettings } from '../utils/settings'
import { ChatMessage } from './chat-message'
import { CornerButton } from './corner-button'
import { openSettingsDialog } from './settings-dialog'

export function App() {
  const {
    messages,
    sending,
    sendMessage,
    retryMessage,
    stopMessage,
    editMessage: restoreMessage,
    canUndoEdit,
    undoEdit,
  } = useChatMessages()
  const [input, setInput] = useState('')
  const textarea = useRef<HTMLTextAreaElement>(null)
  const messageContainer = useRef<HTMLElement>(null)
  const shouldAutoScroll = useRef(true)
  const backendUnavailable = useBackendHealth()

  useClipboardModel()

  useEffect(() => {
    textarea.current?.focus()
  }, [])

  useEffect(() => {
    const container = messageContainer.current
    if (messages.length > 0 && container && shouldAutoScroll.current) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages])

  // biome-ignore lint/correctness/useExhaustiveDependencies: Resize after the controlled value is committed.
  useLayoutEffect(() => {
    const element = textarea.current
    if (!element) {
      return
    }
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 218)}px`
  }, [input])

  useEffect(() => {
    function focusInput(event: KeyboardEvent) {
      if (isInputShortcut(event)) {
        event.preventDefault()
        textarea.current?.focus()
      }
    }

    window.addEventListener('keydown', focusInput)
    return () => window.removeEventListener('keydown', focusInput)
  }, [])

  function editMessage(index: number) {
    if (sending) {
      return
    }
    const content = restoreMessage(index)
    if (content === undefined) {
      return
    }
    setInput(content)
    requestAnimationFrame(() => textarea.current?.focus())
  }

  function handleUndoEdit() {
    if (undoEdit()) {
      setInput('')
      requestAnimationFrame(() => textarea.current?.focus())
    }
  }

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()
    if (!content || sending) {
      return
    }

    await sendMessage(content, () => {
      setInput((current) => (current === input ? '' : current))
    })
    textarea.current?.focus({ preventScroll: true })
  }

  return (
    <div className="mx-auto flex h-dvh w-content flex-col">
      {backendUnavailable && (
        <div
          className="pointer-events-none fixed top-1 left-1 z-20 inline-flex size-7 items-center justify-center rounded-full bg-amber-100 text-amber-700 shadow-sm"
          role="img"
          aria-label="后端服务不可用"
        >
          <WifiOff className="size-4" aria-hidden="true" />
        </div>
      )}
      <main
        ref={messageContainer}
        className="min-h-0 flex-1 overflow-y-auto pt-4"
        onScroll={(event) => {
          const container = event.currentTarget
          shouldAutoScroll.current =
            container.scrollHeight - container.clientHeight - container.scrollTop <= 2
        }}
      >
        <section
          className={cn(
            'min-h-full p-4 sm:p-8',
            'rounded-md border border-surface-border bg-surface shadow-sm',
          )}
          aria-live="polite"
        >
          <CornerButton
            aria-label="设置"
            title="设置"
            onClick={() => openSettingsDialog(readSettings())}
          >
            <SettingsIcon className="size-[1em]" aria-hidden="true" />
          </CornerButton>
          {messages.length === 0 ? (
            <div className="pt-40 text-center text-placeholder-foreground">
              你好！输入消息开始对话。
            </div>
          ) : (
            messages.map((message, index) => (
              <ChatMessage
                key={message.id}
                message={message}
                thinking={sending && index === messages.length - 1 && message.content === ''}
                canRetry={index > 0 && message.role === 'assistant'}
                sending={sending}
                isAnimating={
                  sending && index === messages.length - 1 && message.role === 'assistant'
                }
                onEdit={() => editMessage(index)}
                onRetry={() => void retryMessage(index)}
              />
            ))
          )}
          {canUndoEdit && (
            <div
              className="mx-auto my-4 flex w-fit items-center gap-2 text-sm text-placeholder-foreground"
              role="status"
            >
              <span>已进入编辑模式，可撤销本次编辑</span>
              <button
                className="font-medium text-primary underline-offset-2 hover:underline focus-visible:underline"
                type="button"
                aria-label="撤销编辑"
                title="撤销编辑"
                onClick={handleUndoEdit}
              >
                撤销编辑
              </button>
            </div>
          )}
        </section>
      </main>
      <footer className="shrink-0 py-2">
        <form className="relative flex items-stretch gap-2" onSubmit={submit}>
          <textarea
            ref={textarea}
            className={cn(
              'min-h-16 min-w-0 flex-1 resize-none overflow-y-auto px-3 py-2.5 max-sm:max-h-33',
              'rounded-md leading-6 outline-1 -outline-offset-1 outline-input-border',
              'focus:outline-focus focus:ring-2 focus:ring-focus-ring',
            )}
            rows={2}
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
            }}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                (event.ctrlKey || event.altKey || event.metaKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="Enter 换行，Ctrl/Alt + Enter 发送"
            required
          />
          <button
            className={cn(
              'rounded-md bg-primary px-4 text-primary-foreground transition',
              'hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60',
            )}
            type={sending ? 'button' : 'submit'}
            aria-label={sending ? '停止生成' : '发送'}
            title={sending ? '停止生成' : '发送'}
            onClick={
              sending
                ? (event) => {
                    event.preventDefault()
                    stopMessage()
                  }
                : undefined
            }
          >
            {sending ? <Square className="size-4 fill-current" aria-hidden="true" /> : '发送'}
          </button>
        </form>
      </footer>
    </div>
  )
}

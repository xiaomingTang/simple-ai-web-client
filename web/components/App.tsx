import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useChatMessages } from '../hooks/use-chat-messages'
import { cn } from '../utils/cn'
import { isInputShortcut } from '../utils/keyboard'
import { ChatMessage } from './chat-message'

export function App() {
  const { messages, sending, sendMessage, editMessage: restoreMessage } = useChatMessages()
  const [input, setInput] = useState('')
  const messagesEnd = useRef<HTMLDivElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const messageContainer = useRef<HTMLElement>(null)
  const footer = useRef<HTMLElement>(null)

  useEffect(() => {
    textarea.current?.focus()
  }, [])

  useEffect(() => {
    if (messages.length > 0) {
      messagesEnd.current?.scrollIntoView({ behavior: 'smooth' })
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
    const footerElement = footer.current
    const messageElement = messageContainer.current
    if (!footerElement || !messageElement) {
      return
    }

    const updateFooterHeight = () => {
      messageElement.style.setProperty(
        '--chat-footer-height',
        `${footerElement.getBoundingClientRect().height}px`,
      )
    }
    const observer = new ResizeObserver(updateFooterHeight)
    observer.observe(footerElement)
    updateFooterHeight()

    return () => {
      observer.disconnect()
      messageElement.style.removeProperty('--chat-footer-height')
    }
  }, [])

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

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()
    if (!content || sending) {
      return
    }

    setInput('')
    await sendMessage(content)
    textarea.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <main
        ref={messageContainer}
        className={cn(
          'mx-auto flex flex-col',
          'min-h-dvh w-content pt-4 [--chat-footer-height:5.25rem] pb-[calc(var(--chat-footer-height)+8px)]',
        )}
      >
        <section
          className={cn(
            'flex-1 p-4 sm:p-8',
            'rounded-md border border-surface-border bg-surface shadow-sm',
          )}
          aria-live="polite"
        >
          {messages.length === 0 ? (
            <div className="pt-40 text-center text-placeholder-foreground">
              你好！输入消息开始对话。
            </div>
          ) : (
            messages.map((message, index) => (
              <ChatMessage key={message.id} message={message} onEdit={() => editMessage(index)} />
            ))
          )}
          <div ref={messagesEnd} />
        </section>
      </main>
      <footer
        ref={footer}
        className={cn(
          'fixed bottom-0 left-1/2 z-10 -translate-x-1/2',
          'w-content py-2',
          'rounded-t-md backdrop-blur',
        )}
      >
        <form className="relative flex items-stretch gap-2" onSubmit={submit}>
          <textarea
            ref={textarea}
            className={cn(
              'min-h-16 min-w-0 flex-1 resize-none overflow-y-auto px-3 py-2.5',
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
                (event.ctrlKey || event.altKey) &&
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
            type="submit"
            disabled={sending}
          >
            发送
          </button>
        </form>
      </footer>
    </>
  )
}

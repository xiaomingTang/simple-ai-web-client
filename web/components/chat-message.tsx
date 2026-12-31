import { Check, Copy, PencilLine, RotateCw, Undo2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Streamdown } from 'streamdown'
import type { Message } from '../hooks/use-chat-messages'
import { useCopy } from '../hooks/use-copy'
import { cn } from '../utils/cn'
import { SystemPromptPicker } from './system-prompt-picker'

function CopyButton({ content }: { content: string }) {
  const { copy, isCopy } = useCopy()

  async function copyMessage() {
    try {
      await copy(content)
      toast.dismiss('copy-error')
    } catch (error) {
      console.error('复制消息失败', error)
      toast.error('复制失败，请检查剪贴板权限。', { id: 'copy-error' })
    }
  }

  return (
    <button
      className={cn(
        'inline-flex size-7 items-center justify-center p-2',
        'rounded bg-surface',
        'hover:bg-action focus-visible:bg-action hover:text-action-foreground focus-visible:text-action-foreground',
      )}
      type="button"
      aria-label={isCopy ? '已复制' : '复制消息'}
      title={isCopy ? '已复制' : '复制消息'}
      onClick={copyMessage}
    >
      {isCopy ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
    </button>
  )
}

export function ChatMessage({
  message,
  thinking,
  canRetry,
  sending,
  isAnimating,
  isEditing,
  onEdit,
  onCancelEdit,
  onRetry,
  onSystemPromptSelect,
}: {
  message: Message
  thinking: boolean
  canRetry: boolean
  sending: boolean
  isAnimating: boolean
  isEditing: boolean
  onEdit: () => void
  onCancelEdit: () => void
  onRetry: () => void
  onSystemPromptSelect: (content: string) => void
}) {
  return (
    <article
      className={cn(
        'group relative my-3 w-fit max-w-[90%] md:max-w-[80%] hover:z-10 focus-within:z-10',
        message.role === 'user' && 'ml-auto',
      )}
    >
      <div
        className={cn(
          'rounded-md px-4 py-3',
          'whitespace-pre-wrap wrap-break-word leading-relaxed',
          message.role === 'user'
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground',
        )}
      >
        {thinking ? (
          <span className="whitespace-nowrap" role="status" aria-label="思考中">
            思考中
            <span className="thinking-dots" aria-hidden="true" />
          </span>
        ) : message.role === 'assistant' ? (
          <Streamdown
            className="wrap-anywhere"
            controls={false}
            isAnimating={isAnimating}
            mode={isAnimating ? 'streaming' : 'static'}
          >
            {message.content || '已停止'}
          </Streamdown>
        ) : (
          message.content
        )}
      </div>
      <div
        className={cn(
          'sticky z-10 flex w-max gap-1 mt-1',
          'bottom-1',
          message.role === 'user' ? 'mr-1' : 'ml-1',
          'rounded opacity-0 transition-opacity',
          'group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100',
          isEditing && 'opacity-100',
          message.role === 'user' && 'ml-auto',
          message.role === 'user' && 'flex-row-reverse',
        )}
      >
        {message.content && <CopyButton content={message.content} />}
        {canRetry && (
          <button
            className={cn(
              'inline-flex size-7 items-center justify-center p-2',
              'rounded bg-surface',
              'hover:bg-action focus-visible:bg-action hover:text-action-foreground focus-visible:text-action-foreground',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
            type="button"
            aria-label="重新生成"
            title="重新生成"
            onClick={onRetry}
            disabled={sending}
          >
            <RotateCw className="size-4" aria-hidden="true" />
          </button>
        )}
        {isEditing && (
          <button
            className={cn(
              'inline-flex size-7 items-center justify-center p-2',
              'rounded bg-action text-action-foreground',
            )}
            type="button"
            aria-label="取消编辑"
            title="取消编辑"
            onPointerDown={(event) => event.preventDefault()}
            onClick={onCancelEdit}
          >
            <Undo2 className="size-4" aria-hidden="true" />
          </button>
        )}
        {!isEditing && (message.role === 'user' || message.role === 'system') && (
          <button
            className={cn(
              'inline-flex size-7 items-center justify-center p-2',
              'rounded bg-surface',
              'hover:bg-action focus-visible:bg-action hover:text-action-foreground focus-visible:text-action-foreground',
            )}
            type="button"
            aria-label="编辑消息"
            title="编辑消息"
            onPointerDown={(event) => event.preventDefault()}
            onClick={onEdit}
            disabled={sending}
          >
            <PencilLine className="size-4" aria-hidden="true" />
          </button>
        )}
        {message.role === 'system' && !isEditing && (
          <SystemPromptPicker disabled={sending} onSelect={onSystemPromptSelect} />
        )}
      </div>
    </article>
  )
}

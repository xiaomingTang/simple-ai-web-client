import { Collapse, Menu, MenuItem } from '@mui/material'
import { ChevronDown, ChevronRight, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { cn } from '../utils/cn'
import {
  parseSystemPromptArchive,
  readSystemPromptGroups,
  type SystemPromptGroup,
  saveSystemPromptGroups,
} from '../utils/system-prompts'

const largeArchiveSize = 10 * 1024 * 1024

export function SystemPromptPicker({
  onSelect,
  disabled = false,
}: {
  onSelect: (content: string) => void
  disabled?: boolean
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null)
  const [groups, setGroups] = useState<SystemPromptGroup[]>([])
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void readSystemPromptGroups()
      .then(setGroups)
      .catch((error: unknown) => {
        console.error('读取系统提示词失败', error)
        toast.error('读取已保存的系统提示词失败。')
      })
  }, [])

  async function importArchive(file: File) {
    if (
      file.size > largeArchiveSize &&
      !window.confirm('ZIP 文件超过 10 MB，解压可能需要较长时间。确定继续导入吗？')
    ) {
      return
    }
    try {
      const importedGroups = await parseSystemPromptArchive(file)
      if (importedGroups.length === 0) {
        toast.error('压缩包中没有可用的文件。')
        return
      }
      await saveSystemPromptGroups(importedGroups)
      setGroups(importedGroups)
      setExpandedGroupId(null)
      toast.success(`已替换为 ${importedGroups.length} 个提示词配置。`)
    } catch (error) {
      console.error('导入系统提示词失败', error)
      toast.error('导入失败，请选择有效的 ZIP 压缩文件。')
    }
  }

  function closeMenu() {
    setAnchor(null)
  }

  async function clearGroups() {
    if (groups.length === 0 || !window.confirm('确定清空所有已保存的系统提示词配置吗？')) {
      return
    }
    try {
      await saveSystemPromptGroups([])
      setGroups([])
      setExpandedGroupId(null)
      closeMenu()
      toast.success('已清空系统提示词配置。')
    } catch (error) {
      console.error('清空系统提示词失败', error)
      toast.error('清空失败，请稍后重试。')
    }
  }

  return (
    <>
      <button
        className={cn(
          'inline-flex size-7 items-center justify-center gap-0.5 p-1',
          'rounded bg-surface hover:bg-action hover:text-action-foreground',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
        type="button"
        disabled={disabled}
        aria-label="系统提示词"
        title="切换系统提示词"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <ChevronDown className="size-4" aria-hidden="true" />
      </button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={closeMenu}
        slotProps={{
          paper: {
            sx: {
              maxHeight: 'calc(100dvh - 32px)',
              minWidth: 240,
              overflow: 'hidden',
            },
          },
        }}
      >
        <div className="flex gap-1 border-b border-surface-border bg-surface p-1">
          <button
            className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-1.5 text-sm hover:bg-muted"
            type="button"
            onClick={() => {
              closeMenu()
              input.current?.click()
            }}
          >
            <Upload className="size-4" aria-hidden="true" />
            导入提示词
          </button>
          <button
            className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-1.5 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={groups.length === 0}
            onClick={() => void clearGroups()}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            清空
          </button>
        </div>
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(100dvh - 90px)' }}>
          {groups.length > 0 && <div className="my-1 border-t border-surface-border" />}
          {groups.map((group) => (
            <div key={group.id}>
              <MenuItem
                onClick={() => {
                  setExpandedGroupId((current) => (current === group.id ? null : group.id))
                }}
                aria-expanded={expandedGroupId === group.id}
              >
                <ChevronRight
                  className={cn(
                    'mr-1 size-4 transition-transform',
                    expandedGroupId === group.id && 'rotate-90',
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{group.name}</span>
              </MenuItem>
              <Collapse in={expandedGroupId === group.id} timeout="auto" unmountOnExit>
                {group.files.map((file) => (
                  <MenuItem
                    key={file.id}
                    sx={{ pl: 5 }}
                    onClick={() => {
                      onSelect(file.content)
                      closeMenu()
                      toast.success(`已切换到「${file.name}」。`)
                    }}
                  >
                    <span className="max-w-55 truncate">{file.name}</span>
                  </MenuItem>
                ))}
              </Collapse>
            </div>
          ))}
        </div>
      </Menu>
      <input
        ref={input}
        className="hidden"
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) {
            void importArchive(file)
          }
        }}
      />
    </>
  )
}

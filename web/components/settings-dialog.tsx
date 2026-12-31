import NiceModal, { type NiceModalHocProps, useModal } from '@ebay/nice-modal-react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Link,
  TextField,
} from '@mui/material'
import { ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useClipboardModel } from '../hooks/use-clipboard-model'
import { type Settings, saveSettings } from '../utils/settings'

const SettingsDialog = NiceModal.create((initialSettings: Settings) => {
  const modal = useModal()
  const [apiKey, setApiKey] = useState(initialSettings.apiKey)
  const [model, setModel] = useState(initialSettings.model)

  const { suggestedModel, setSuggestedModel } = useClipboardModel()

  function close() {
    modal.resolve()
    void modal.hide()
  }

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!apiKey.trim()) {
      toast.error('请填写 API Key。')
      return
    }
    if (!model.trim()) {
      toast.error('请填写 AI 模型。')
      return
    }
    try {
      saveSettings({ apiKey: apiKey.trim(), model: model.trim() })
      close()
    } catch {
      toast.error('保存设置失败，请检查浏览器本地存储是否可用。')
    }
  }

  return (
    <Dialog
      open={modal.visible}
      onClose={close}
      slotProps={{ transition: { onExited: () => modal.remove() } }}
      fullWidth
      maxWidth="xs"
      aria-labelledby="settings-title"
    >
      <form onSubmit={save}>
        <DialogTitle id="settings-title" sx={{ px: 3, pt: 2, pb: 1 }}>
          设置
        </DialogTitle>
        <DialogContent sx={{ px: 3, py: 0 }}>
          <TextField
            autoFocus
            fullWidth
            size="small"
            margin="dense"
            label="API Key"
            type="password"
            autoComplete="off"
            helperText={
              <Link
                href="https://openrouter.ai/workspaces/default/keys"
                target="_blank"
                rel="noopener noreferrer"
              >
                获取 API Key
              </Link>
            }
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
          <TextField
            fullWidth
            size="small"
            required
            margin="dense"
            label="AI 模型"
            helperText={
              <Link href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer">
                浏览可用模型
              </Link>
            }
            slotProps={{
              input: {
                endAdornment:
                  suggestedModel && suggestedModel !== model ? (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={`粘贴模型 ${suggestedModel}`}
                        title={`粘贴 ${suggestedModel}`}
                        edge="end"
                        onClick={() => {
                          setModel(suggestedModel)
                          setSuggestedModel(null)
                        }}
                      >
                        <ClipboardPaste size={18} aria-hidden="true" />
                      </IconButton>
                    </InputAdornment>
                  ) : undefined,
              },
            }}
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 1.5, pt: 0 }}>
          <Button onClick={close}>取消</Button>
          <Button type="submit" variant="contained">
            保存
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
})

export function openSettingsDialog(initialSettings: Settings) {
  return NiceModal.show<void, Settings & NiceModalHocProps, Settings>(
    SettingsDialog,
    initialSettings,
  )
}

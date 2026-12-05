import NiceModal from '@ebay/nice-modal-react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { App } from './components/App'
import './styles.css'

const root = document.getElementById('root')
if (!root) {
  throw new Error('找不到 React 根节点。')
}
createRoot(root).render(
  <NiceModal.Provider>
    <App />
    <Toaster />
  </NiceModal.Provider>,
)

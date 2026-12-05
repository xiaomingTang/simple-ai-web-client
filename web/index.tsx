import { createRoot } from 'react-dom/client'
import { App } from './components/App'
import './styles.css'
import { Toaster } from 'react-hot-toast'

const root = document.getElementById('root')
if (!root) {
  throw new Error('找不到 React 根节点。')
}
createRoot(root).render(
  <>
    <App />
    <Toaster />
  </>,
)

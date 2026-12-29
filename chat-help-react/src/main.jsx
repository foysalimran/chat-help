import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// In dev the Vite Dev Helper loads this module on every wp-admin screen, so
// only mount when the plugin's root node is actually on the page.
const container = document.getElementById('chat_help_pro_react')

if (container) {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

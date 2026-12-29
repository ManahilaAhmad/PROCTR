import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { installAuthenticatedFetch } from './config/apiConfig.js'
import { installDoubleClickGuard } from './utils/doubleClickGuard.js'

installAuthenticatedFetch()
installDoubleClickGuard()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import App from './App'
import { installSquircles } from './lib/squircle'
import { installViewportHeal } from './lib/viewportHeal'

import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/theme-dark.css'

// Before the first render, so the first frame already has its corners.
installSquircles()
// Closes the blank strip an iPhone home-screen app gets after the keyboard.
installViewportHeal()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>
)

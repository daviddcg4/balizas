import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AndroidAutoProvider } from './components/AndroidAutoProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AndroidAutoProvider>
      <App />
    </AndroidAutoProvider>
  </StrictMode>,
)

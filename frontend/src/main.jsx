import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { TemaProvider } from './context/TemaContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { PengaturanProvider } from './context/PengaturanContext.jsx'
import { TransaksiProvider } from './context/TransaksiContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <TemaProvider>
        <AuthProvider>
          <PengaturanProvider>
            <TransaksiProvider>
              <App />
            </TransaksiProvider>
          </PengaturanProvider>
        </AuthProvider>
      </TemaProvider>
    </BrowserRouter>
  </StrictMode>,
)
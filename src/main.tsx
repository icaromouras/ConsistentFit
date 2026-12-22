import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Protecao from './Protecao.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Protecao>
      <App />
    </Protecao>
  </StrictMode>,
)

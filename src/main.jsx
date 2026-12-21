import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito' // fonte arredondada, funciona sem internet
import './index.css'
import App from './App.jsx'
import { registerSW } from 'virtual:pwa-register'
import './lib/instalar' // guarda o convite de instalação assim que ele chegar
import { aplicarPreferencias } from './lib/preferencias'

aplicarPreferencias()

registerSW({ immediate: true }) // atualiza o app sozinho quando sai versão nova

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { useSyncExternalStore } from 'react'

// O navegador avisa (uma vez só) quando o site pode ser instalado: guardamos o aviso para o botão usar
let convite = null
let instalado = false
const ouvintes = new Set()
const avisarTodos = () => ouvintes.forEach((f) => f())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  convite = e
  avisarTodos()
})
window.addEventListener('appinstalled', () => {
  convite = null
  instalado = true
  avisarTodos()
})

function estado() {
  const aberto = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  if (aberto || instalado) return 'instalado'
  return convite ? 'pronto' : 'manual'
}

export function useInstalacao() {
  return useSyncExternalStore((f) => {
    ouvintes.add(f)
    return () => ouvintes.delete(f)
  }, estado)
}

// Abre a janela de instalação do próprio navegador
export async function instalar() {
  if (!convite) return
  const c = convite
  convite = null // cada convite só pode ser usado uma vez
  c.prompt()
  await c.userChoice
  avisarTodos()
}

import { useSyncExternalStore } from 'react'
import { ler, salvar } from './armazenamento'

// Preferências deste aparelho: cor principal, menos animações e mostrar o Lume
const PADRAO = { cor: 'violeta', calmo: false, lume: true }

function carregar() {
  try {
    return { ...PADRAO, ...JSON.parse(ler('lumen:preferencias', '{}')) }
  } catch {
    return PADRAO
  }
}

let atual = carregar()
const ouvintes = new Set()

// Passa as preferências para o <html>, onde o CSS consegue enxergar
export function aplicarPreferencias() {
  document.documentElement.dataset.cor = atual.cor
  document.documentElement.dataset.calmo = atual.calmo ? 'sim' : 'nao'
}

export function mudarPreferencia(chave, valor) {
  atual = { ...atual, [chave]: valor }
  salvar('lumen:preferencias', JSON.stringify(atual))
  aplicarPreferencias()
  ouvintes.forEach((avisar) => avisar())
}

export function usePreferencias() {
  return useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar)
      return () => ouvintes.delete(avisar)
    },
    () => atual,
  )
}

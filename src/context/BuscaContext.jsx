import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { BuscaRapida } from '../components/BuscaRapida'

const BuscaContext = createContext(() => {})

// Deixa qualquer tela abrir a busca, e liga o atalho Ctrl+K (ou Cmd+K no Mac)
export function BuscaProvider({ children }) {
  const [aberta, setAberta] = useState(false)
  const abrir = useCallback(() => setAberta(true), [])

  useEffect(() => {
    function atalho(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAberta((a) => !a)
      }
    }
    window.addEventListener('keydown', atalho)
    return () => window.removeEventListener('keydown', atalho)
  }, [])

  return (
    <BuscaContext.Provider value={abrir}>
      {children}
      <BuscaRapida aberta={aberta} onFechar={() => setAberta(false)} />
    </BuscaContext.Provider>
  )
}

export const useBusca = () => useContext(BuscaContext)

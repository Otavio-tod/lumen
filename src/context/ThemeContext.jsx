import { createContext, useContext, useEffect, useState } from 'react'
import { ler, salvar } from '../lib/armazenamento'

const ThemeContext = createContext(null)
const midiaEscura = window.matchMedia('(prefers-color-scheme: dark)')

// tema: 'sistema' | 'claro' | 'escuro'
export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(() => ler('lumen-tema', 'sistema'))

  useEffect(() => {
    function aplicar() {
      const escuro = tema === 'escuro' || (tema === 'sistema' && midiaEscura.matches)
      document.documentElement.dataset.theme = escuro ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? '#101312' : '#F2F1EC')
    }
    aplicar()
    salvar('lumen-tema', tema)

    // Se estiver em "sistema", acompanha quando o Windows/celular trocar de tema
    midiaEscura.addEventListener('change', aplicar)
    return () => midiaEscura.removeEventListener('change', aplicar)
  }, [tema])

  return <ThemeContext.Provider value={{ tema, setTema }}>{children}</ThemeContext.Provider>
}

export const useTema = () => useContext(ThemeContext)

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { limparMemoria } from '../lib/guardado'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    // 1) Vê se já tem alguém logado (salvo no navegador)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCarregando(false)
    })

    // 2) Fica "escutando" quando a pessoa entra ou sai
    const { data } = supabase.auth.onAuthStateChange((_evento, novaSession) => {
      setSession(novaSession)
      if (!novaSession) {
        limparMemoria() // saiu da conta: esquece os dados
        // Sessão que expirou também apaga a cópia offline, não só o botão "Sair"
        window.caches?.delete('lumen-api').catch(() => {})
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const valor = {
    session,
    user: session?.user ?? null,
    carregando,
    // Ao sair, apaga também a cópia offline dos dados (outra pessoa no mesmo navegador não vê)
    sair: async () => {
      await supabase.auth.signOut()
      try {
        await caches.delete('lumen-api')
      } catch {
        // sem cache, sem problema
      }
    },
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

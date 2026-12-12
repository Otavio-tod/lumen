import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { listarEventos, atualizarEvento, listarTarefas, atualizarTarefa } from '../lib/dados'
import { chaveDia, hojeISO, somarDias, TIPOS_EVENTO } from '../lib/formato'
import { useToast } from './ToastContext'

const NotificacoesContext = createContext(null)

// Junta o que tem data: eventos e tarefas sem marcação (30 dias pra trás, 7 pra frente)
async function buscar() {
  const hoje = hojeISO()
  const desde = somarDias(hoje, -30)
  const ate = somarDias(hoje, 7)
  const [eventos, tarefas] = await Promise.all([
    listarEventos(new Date(desde + 'T00:00').toISOString(), new Date(somarDias(ate, 1) + 'T00:00').toISOString()),
    listarTarefas(),
  ])

  const deEventos = eventos
    .filter((e) => e.concluido !== true && e.concluido !== false)
    .map((e) => ({
      id: e.id,
      tipoItem: 'evento',
      titulo: e.titulo,
      dia: chaveDia(e.inicio),
      emoji: TIPOS_EVENTO[e.tipo].emoji,
    }))
  const deTarefas = tarefas
    .filter((t) => t.status !== 'feito' && t.prazo && t.prazo >= desde && t.prazo <= ate)
    .map((t) => ({ id: t.id, tipoItem: 'tarefa', titulo: t.titulo, dia: t.prazo, emoji: '☑️' }))

  return [...deEventos, ...deTarefas].sort((a, b) => a.dia.localeCompare(b.dia))
}

export function NotificacoesProvider({ children }) {
  const avisar = useToast()
  const { pathname } = useLocation()
  const [itens, setItens] = useState(null) // null = carregando
  const [falhou, setFalhou] = useState(false)

  const recarregar = useCallback(() => {
    buscar()
      .then((lista) => {
        setItens(lista)
        setFalhou(false)
      })
      .catch(() => setFalhou(true))
  }, [])

  // Atualiza ao abrir o app e sempre que você troca de página
  useEffect(recarregar, [recarregar, pathname])

  async function marcar(item, feito) {
    try {
      if (item.tipoItem === 'tarefa') await atualizarTarefa(item.id, { status: 'feito' })
      else await atualizarEvento(item.id, { concluido: feito })
      setItens((l) => l.filter((x) => x.id !== item.id))
      avisar(feito ? 'Marcado como feito' : 'Marcado como não feito', 'sucesso')
    } catch {
      avisar('Não consegui salvar a marcação', 'erro')
    }
  }

  // O número vermelho conta só o que pede atenção agora: atrasados + hoje
  const pendentes = (itens || []).filter((i) => i.dia <= hojeISO()).length

  return (
    <NotificacoesContext.Provider value={{ itens, falhou, pendentes, marcar, recarregar }}>
      {children}
    </NotificacoesContext.Provider>
  )
}

export const useNotificacoes = () => useContext(NotificacoesContext)

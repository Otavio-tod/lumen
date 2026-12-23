import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Plus, CheckSquare } from 'lucide-react'
import { listarEventos, criarEvento, atualizarEvento, excluirEvento, listarTarefas, atualizarTarefa, listarMaterias } from '../lib/dados'
import { TIPOS_EVENTO, chaveDia, hojeISO, somarDias } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { useNotificacoes } from '../context/NotificacoesContext'
import { Segmentado } from '../components/Formulario'
import { ModalEvento } from '../components/ModalEvento'
import { useGuardado } from '../lib/guardado'

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const diaDaSemana = (chave) => new Date(chave + 'T12:00').getDay() // 0 = domingo
const inicioDoMes = (chave) => chave.slice(0, 8) + '01'

function mudarMes(chave, quantos) {
  const d = new Date(chave + 'T12:00')
  d.setDate(1)
  d.setMonth(d.getMonth() + quantos)
  return chaveDia(d)
}

export default function Calendario() {
  const avisar = useToast()
  const navegar = useNavigate()
  const { recarregar } = useNotificacoes()
  const hoje = hojeISO()
  const [modo, setModo] = useState('mes')
  const [diaSel, setDiaSel] = useState(hoje)
  const [mes, setMes] = useState(inicioDoMes(hoje))
  const [direcao, setDirecao] = useState(0) // pra animação deslizar pro lado certo
  const [eventos, setEventos] = useGuardado('calendario:eventos', [])
  const [tarefas, setTarefas] = useGuardado('tarefas', [])
  const [materias, setMaterias] = useGuardado('materias', [])
  const [editando, setEditando] = useState(null)

  // Quais dias aparecem na tela
  const dias = useMemo(() => {
    const primeiro = modo === 'mes' ? mes : diaSel
    const inicio = somarDias(primeiro, -diaDaSemana(primeiro))
    return Array.from({ length: modo === 'mes' ? 42 : 7 }, (_, i) => somarDias(inicio, i))
  }, [modo, mes, diaSel])

  useEffect(() => {
    Promise.all([listarTarefas(), listarMaterias()])
      .then(([t, m]) => {
        setTarefas(t)
        setMaterias(m)
      })
      .catch(() => {})
  }, [])

  // Busca só os eventos dos dias visíveis
  const inicioISO = new Date(dias[0] + 'T00:00').toISOString()
  const fimISO = new Date(somarDias(dias[dias.length - 1], 1) + 'T00:00').toISOString()
  useEffect(() => {
    listarEventos(inicioISO, fimISO)
      .then(setEventos)
      .catch(() => avisar('Não consegui carregar o calendário', 'erro'))
  }, [inicioISO, fimISO, avisar])

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias])

  // Junta eventos e prazos de tarefas por dia: { '2026-12-10': [...] }
  const porDia = useMemo(() => {
    const mapa = {}
    const por = (chave) => (mapa[chave] ||= [])
    for (const e of eventos) {
      por(chaveDia(e.inicio)).push({
        ...e,
        dia: chaveDia(e.inicio),
        tipoItem: 'evento',
        cor: materiaPorId[e.materia_id]?.cor || TIPOS_EVENTO[e.tipo].cor,
      })
    }
    for (const t of tarefas.filter((x) => x.prazo)) {
      por(t.prazo).push({
        ...t,
        dia: t.prazo,
        tipoItem: 'tarefa',
        concluido: t.status === 'feito' ? true : null,
        cor: materiaPorId[t.materia_id]?.cor || '#98989D',
      })
    }
    return mapa
  }, [eventos, tarefas, materiaPorId])

  function navegarPeriodo(passo) {
    setDirecao(passo)
    if (modo === 'mes') {
      const novo = mudarMes(mes, passo)
      setMes(novo)
      setDiaSel(novo.slice(0, 7) === hoje.slice(0, 7) ? hoje : novo)
    } else {
      const novo = somarDias(diaSel, passo * 7)
      setDiaSel(novo)
      setMes(inicioDoMes(novo))
    }
  }

  function irHoje() {
    setDirecao(hoje < diaSel ? -1 : 1)
    setDiaSel(hoje)
    setMes(inicioDoMes(hoje))
  }

  function abrirItem(item) {
    if (item.tipoItem === 'tarefa') navegar('/tarefas')
    else setEditando(item)
  }

  async function salvar(dados) {
    const alvo = editando
    setEditando(null)
    try {
      if (alvo.id) {
        setEventos((l) => l.map((e) => (e.id === alvo.id ? { ...e, ...dados } : e)))
        await atualizarEvento(alvo.id, dados)
      } else {
        const novo = await criarEvento(dados)
        setEventos((l) => [...l, novo].sort((a, b) => a.inicio.localeCompare(b.inicio)))
        avisar('Evento criado', 'sucesso')
      }
      recarregar()
    } catch {
      avisar('Não consegui salvar o evento', 'erro')
    }
  }

  async function excluir(ev) {
    setEditando(null)
    setEventos((l) => l.filter((e) => e.id !== ev.id))
    try {
      await excluirEvento(ev.id)
      recarregar()
    } catch {
      avisar('Não consegui excluir', 'erro')
    }
  }

  // Marca como feito (true) ou não feito (false). Clicar de novo desmarca (null).
  async function marcar(item, valor) {
    const novo = item.concluido === valor ? null : valor
    const trocar = (lista, mudancas) => lista.map((x) => (x.id === item.id ? { ...x, ...mudancas } : x))
    try {
      if (item.tipoItem === 'tarefa') {
        const status = novo ? 'feito' : 'a_fazer'
        await atualizarTarefa(item.id, { status })
        setTarefas((l) => trocar(l, { status }))
      } else {
        await atualizarEvento(item.id, { concluido: novo })
        setEventos((l) => trocar(l, { concluido: novo }))
      }
      recarregar() // atualiza o número das notificações
    } catch {
      avisar('Não consegui salvar a marcação', 'erro')
    }
  }

  const titulo =
    modo === 'mes'
      ? new Date(mes + 'T12:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      : `${new Date(dias[0] + 'T12:00').getDate()} – ${new Date(dias[6] + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`
  const itensDoDia = porDia[diaSel] || []

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-semibold tracking-tight">Calendário</h1>
        <div className="w-40">
          <Segmentado
            id="cal-modo"
            valor={modo}
            onMudar={setModo}
            opcoes={[
              ['mes', 'Mês'],
              ['semana', 'Semana'],
            ]}
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setEditando({ data: diaSel })}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-medium text-on-primary"
        >
          <Plus size={17} /> Evento
        </motion.button>
      </div>

      <div className="mt-5 flex items-center gap-1">
        <h2 className="mr-auto text-lg font-semibold first-letter:uppercase">{titulo}</h2>
        <button
          onClick={irHoje}
          className="rounded-lg px-2.5 py-1 text-sm font-medium text-primary hover:bg-primary/10"
        >
          Hoje
        </button>
        <button onClick={() => navegarPeriodo(-1)} className="rounded-lg p-1.5 hover:bg-line/60 max-md:p-2.5" aria-label="Anterior">
          <ChevronLeft size={20} />
        </button>
        <button onClick={() => navegarPeriodo(1)} className="rounded-lg p-1.5 hover:bg-line/60 max-md:p-2.5" aria-label="Próximo">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="mt-3 overflow-hidden">
        <AnimatePresence mode="wait" initial={false} custom={direcao}>
          <motion.div
            key={modo + dias[0]}
            custom={direcao}
            initial={{ opacity: 0, x: direcao * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direcao * -24 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {modo === 'mes' ? (
              <div className="sombra overflow-hidden rounded-2xl border border-line bg-card">
                <div className="grid grid-cols-7 border-b border-line">
                  {DIAS_SEMANA.map((d) => (
                    <div key={d} className="py-2 text-center text-xs font-medium text-muted">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {dias.map((dia) => (
                    <CelulaDia
                      key={dia}
                      dia={dia}
                      itens={porDia[dia] || []}
                      foraDoMes={dia.slice(0, 7) !== mes.slice(0, 7)}
                      hoje={dia === hoje}
                      selecionado={dia === diaSel}
                      onSelecionar={() => setDiaSel(dia)}
                      onAbrir={abrirItem}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
                {dias.map((dia) => (
                  <div
                    key={dia}
                    onClick={() => setDiaSel(dia)}
                    className={`sombra min-h-24 rounded-2xl border bg-card p-2 md:min-h-64 ${dia === diaSel ? 'border-primary' : 'border-line'}`}
                  >
                    <p className={`mb-1.5 text-xs font-medium ${dia === hoje ? 'text-primary' : 'text-muted'}`}>
                      {DIAS_SEMANA[diaDaSemana(dia)]} {new Date(dia + 'T12:00').getDate()}
                    </p>
                    <div className="space-y-1">
                      {(porDia[dia] || []).map((it) => (
                        <ChipItem key={it.id} item={it} onAbrir={abrirItem} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Lista do dia escolhido (no celular é onde dá pra ler os eventos) */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold first-letter:uppercase">
            {new Date(diaSel + 'T12:00').toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </h3>
          <button onClick={() => setEditando({ data: diaSel })} className="text-sm font-medium text-primary">
            + Evento neste dia
          </button>
        </div>
        <div className="mt-2 space-y-1.5">
          {itensDoDia.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              Nada marcado
            </p>
          ) : (
            itensDoDia.map((it) => (
              <LinhaItem
                key={it.id}
                item={it}
                materia={materiaPorId[it.materia_id]}
                passou={it.dia < hoje}
                onAbrir={abrirItem}
                onMarcar={marcar}
              />
            ))
          )}
        </div>
      </div>

      <ModalEvento
        evento={editando}
        materias={materias}
        onSalvar={salvar}
        onExcluir={excluir}
        onFechar={() => setEditando(null)}
      />
    </div>
  )
}

function CelulaDia({ dia, itens, foraDoMes, hoje, selecionado, onSelecionar, onAbrir }) {
  return (
    <div
      onClick={onSelecionar}
      className={`h-16 cursor-pointer border-b border-r border-line p-1 transition-colors md:h-28 md:p-1.5 [&:nth-child(7n)]:border-r-0 ${
        selecionado ? 'bg-primary/8' : 'hover:bg-line/30'
      }`}
    >
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
          hoje ? 'bg-primary text-on-primary' : foraDoMes ? 'text-muted/50' : ''
        }`}
      >
        {new Date(dia + 'T12:00').getDate()}
      </span>
      {/* Celular: bolinhas | Computador: nomes */}
      <div className="mt-1 flex flex-wrap gap-0.5 md:hidden">
        {itens.slice(0, 4).map((it) => (
          <span key={it.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: it.cor }} />
        ))}
      </div>
      <div className="mt-0.5 hidden space-y-0.5 md:block">
        {itens.slice(0, 3).map((it) => (
          <ChipItem key={it.id} item={it} onAbrir={onAbrir} />
        ))}
        {itens.length > 3 && <p className="px-1 text-[11px] text-muted">+{itens.length - 3} mais</p>}
      </div>
    </div>
  )
}

function ChipItem({ item, onAbrir }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onAbrir(item)
      }}
      className="block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium"
      style={{ backgroundColor: item.cor + '30' }}
      title={item.titulo}
    >
      {item.concluido === true && '✅ '}
      {item.concluido === false && '❌ '}
      {item.tipoItem === 'tarefa' ? (item.concluido ? '' : '☐ ') : TIPOS_EVENTO[item.tipo].emoji + ' '}
      {item.titulo}
    </button>
  )
}

function LinhaItem({ item, materia, passou, onAbrir, onMarcar }) {
  const evento = item.tipoItem === 'evento'
  // Os botões aparecem quando a data já passou (ou se o item já foi marcado)
  const podeMarcar = passou || item.concluido === true || item.concluido === false
  const classeBotao = (ativo, corAtiva) =>
    `rounded-lg border px-2.5 py-1 text-xs font-medium ${ativo ? corAtiva : 'border-line text-muted hover:bg-line/60'}`

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 hover:border-muted/40"
    >
      <button onClick={() => onAbrir(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: item.cor }} />
        <span className="text-lg">
          {evento ? TIPOS_EVENTO[item.tipo].emoji : <CheckSquare size={18} className="text-muted" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{item.titulo}</span>
          <span className="block truncate text-xs text-muted">
            {evento ? TIPOS_EVENTO[item.tipo].nome : 'Prazo de tarefa'}
            {evento && !item.dia_inteiro && ` · ${new Date(item.inicio).toTimeString().slice(0, 5)}`}
            {materia && ` · ${materia.emoji} ${materia.nome}`}
          </span>
        </span>
      </button>
      {podeMarcar && (
        <span className="ml-auto flex gap-1.5">
          <button
            onClick={() => onMarcar(item, true)}
            aria-pressed={item.concluido === true}
            className={classeBotao(item.concluido === true, 'border-success text-success')}
          >
            ✓ Feito
          </button>
          {evento && (
            <button
              onClick={() => onMarcar(item, false)}
              aria-pressed={item.concluido === false}
              className={classeBotao(item.concluido === false, 'border-danger text-danger')}
            >
              ✕ Não feito
            </button>
          )}
        </span>
      )}
    </motion.div>
  )
}

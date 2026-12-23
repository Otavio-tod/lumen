import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus, Flag, CalendarDays, Check, Play } from 'lucide-react'
import { listarTarefas, criarTarefa, atualizarTarefa, excluirTarefa, listarMaterias } from '../lib/dados'
import { PRIORIDADES, diasAte, textoPrazo } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { usePomodoro } from '../context/PomodoroContext'
import { Lume } from '../components/Lume'
import { EVENTO_TAREFA, avisarLume, proximoPrazoDe } from '../lib/lumeFrases'
import { ChipsMateria } from '../components/ChipsMateria'
import { ModalTarefa } from '../components/ModalTarefa'
import { Confirmar } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { useGuardado } from '../lib/guardado'

const COLUNAS = [
  { id: 'a_fazer', nome: 'A fazer', cor: 'bg-muted' },
  { id: 'fazendo', nome: 'Fazendo', cor: 'bg-primary' },
  { id: 'feito', nome: 'Feito', cor: 'bg-success' },
]
const ehColuna = (id) => COLUNAS.some((c) => c.id === id)
const porOrdem = (a, b) => a.ordem - b.ordem

export default function Tarefas() {
  const avisar = useToast()
  const [tarefas, setTarefas] = useGuardado('tarefas', null)
  const [materias, setMaterias] = useGuardado('materias', [])
  const [editando, setEditando] = useState(null) // null | {status} (nova) | tarefa
  const [arrastando, setArrastando] = useState(null)
  const [limparAberto, setLimparAberto] = useState(false)
  const [filtro, setFiltro] = useState(null) // id da matéria (null = todas)
  const antesDoArraste = useRef(null)
  const faixaRef = useRef(null) // a faixa que rola pro lado no celular (onde ficam as 3 colunas)
  const [colAtiva, setColAtiva] = useState('a_fazer') // coluna que está aparecendo no celular (aba destacada)
  const pomo = usePomodoro()
  const navegar = useNavigate()

  useEffect(() => {
    Promise.all([listarTarefas(), listarMaterias()])
      .then(([t, m]) => {
        setTarefas(t)
        setMaterias(m)
      })
      .catch(() => {
        setTarefas((v) => v ?? [])
        avisar('Não consegui carregar as tarefas', 'erro')
      })
  }, [avisar])

  // Celular: descobre qual coluna está no meio da tela enquanto a pessoa desliza, pra destacar a aba certa.
  // O IntersectionObserver só observa (não mexe em nada), então o arrastar do dnd-kit não é afetado.
  const carregado = tarefas !== null
  useEffect(() => {
    const faixa = faixaRef.current
    if (!carregado || !faixa || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) setColAtiva(e.target.dataset.coluna)
        }
      },
      { root: faixa, threshold: 0.6 }, // a coluna conta como "ativa" quando 60% dela aparece
    )
    faixa.querySelectorAll('[data-coluna]').forEach((el) => observador.observe(el))
    return () => observador.disconnect()
  }, [carregado])

  // Clicar numa aba rola a faixa até a coluna (sem animação se a pessoa pediu menos movimento no sistema)
  const irParaColuna = (id) => {
    const el = faixaRef.current?.querySelector(`[data-coluna="${id}"]`)
    if (!el) return
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', inline: 'center', block: 'nearest' })
    setColAtiva(id)
  }

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias])
  const colunaDe = (id) => (ehColuna(id) ? id : tarefas.find((t) => t.id === id)?.status)
  const ultimaOrdem = (status) => Math.max(0, ...tarefas.filter((t) => t.status === status).map((t) => t.ordem))

  // Salva no banco; se falhar, volta a tela como estava
  async function salvar(id, mudancas, comoEstava) {
    try {
      await atualizarTarefa(id, mudancas)
    } catch {
      setTarefas(comoEstava)
      avisar('Não consegui salvar a tarefa', 'erro')
    }
  }

  // ---------- Arrastar e soltar ----------
  // Mouse: só começa a arrastar depois de mover 6px (assim o clique ainda abre a tarefa)
  // Celular: segura 0,18s pra arrastar (senão atrapalharia a rolagem)
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function aoComecar({ active }) {
    antesDoArraste.current = tarefas
    setArrastando(active.id)
  }

  // Passou por cima de outra coluna: move a tarefa pra lá (só na tela, por enquanto)
  function aoPassar({ active, over }) {
    if (!over) return
    const de = colunaDe(active.id)
    const para = colunaDe(over.id)
    if (!para || de === para) return
    const alvo = tarefas.find((t) => t.id === over.id)
    setTarefas((l) =>
      l.map((t) => (t.id === active.id ? { ...t, status: para, ordem: alvo ? alvo.ordem - 0.001 : 1e9 } : t)),
    )
  }

  // Soltou: calcula a posição final e salva
  function aoSoltar({ active, over }) {
    setArrastando(null)
    const comoEstava = antesDoArraste.current
    if (!over) return setTarefas(comoEstava)
    const coluna = colunaDe(over.id)
    const lista = tarefas.filter((t) => t.status === coluna).sort(porOrdem)
    const de = lista.findIndex((t) => t.id === active.id)
    const para = ehColuna(over.id) ? lista.length - 1 : lista.findIndex((t) => t.id === over.id)
    const nova = arrayMove(lista, de, para)
    const i = nova.findIndex((t) => t.id === active.id)
    const antes = nova[i - 1]?.ordem
    const depois = nova[i + 1]?.ordem
    // A nova "ordem" fica no meio das vizinhas (assim só 1 tarefa é salva, não a lista toda)
    const ordem =
      antes === undefined && depois === undefined
        ? 1
        : antes === undefined
          ? depois - 1
          : depois === undefined
            ? antes + 1
            : (antes + depois) / 2
    setTarefas((l) => l.map((t) => (t.id === active.id ? { ...t, status: coluna, ordem } : t)))
    const original = comoEstava.find((t) => t.id === active.id)
    if (original.status !== coluna || original.ordem !== ordem) {
      salvar(active.id, { status: coluna, ordem }, comoEstava)
      if (coluna === 'feito' && original.status !== 'feito') {
        avisar('Tarefa concluída! 🎉', 'sucesso')
        avisarLume(EVENTO_TAREFA)
      }
    }
  }

  // ---------- Ações rápidas do cartão ----------
  function mover(t, status) {
    const mudancas = { status, ordem: ultimaOrdem(status) + 1 }
    const comoEstava = tarefas
    setTarefas((l) => l.map((x) => (x.id === t.id ? { ...x, ...mudancas } : x)))
    salvar(t.id, mudancas, comoEstava)
  }

  function concluir(t) {
    mover(t, 'feito')
    avisar('Tarefa concluída! 🎉', 'sucesso')
    avisarLume(EVENTO_TAREFA)
  }

  function focar(t) {
    // Com um Pomodoro em andamento, não troca a matéria (senão o tempo iria pra matéria errada)
    if (pomo.rodando || pomo.restanteMs < pomo.totalMs) avisar('Já tem um Pomodoro em andamento', 'info')
    else pomo.escolherMateria(t.materia_id || null)
    if (t.status === 'a_fazer') mover(t, 'fazendo')
    navegar('/foco')
  }

  // ---------- Criar / editar / excluir ----------
  async function criarRapido(status, titulo) {
    try {
      const nova = await criarTarefa({ titulo, status, materia_id: filtro, ordem: ultimaOrdem(status) + 1 })
      setTarefas((l) => [...l, nova])
    } catch {
      avisar('Não consegui criar a tarefa', 'erro')
    }
  }

  async function salvarModal(dados) {
    const alvo = editando
    setEditando(null)
    if (alvo.id) {
      const comoEstava = tarefas
      const mudancas = alvo.status !== dados.status ? { ...dados, ordem: ultimaOrdem(dados.status) + 1 } : dados
      setTarefas((l) => l.map((t) => (t.id === alvo.id ? { ...t, ...mudancas } : t)))
      salvar(alvo.id, mudancas, comoEstava)
      if (dados.status === 'feito' && alvo.status !== 'feito') avisarLume(EVENTO_TAREFA)
    } else {
      try {
        const nova = await criarTarefa({ ...dados, ordem: ultimaOrdem(dados.status) + 1 })
        setTarefas((l) => [...l, nova])
      } catch {
        avisar('Não consegui criar a tarefa', 'erro')
      }
    }
  }

  async function excluir(t) {
    setEditando(null)
    const comoEstava = tarefas
    setTarefas((l) => l.filter((x) => x.id !== t.id))
    try {
      await excluirTarefa(t.id)
    } catch {
      setTarefas(comoEstava)
      avisar('Não consegui excluir', 'erro')
    }
  }

  async function limparFeitas() {
    setLimparAberto(false)
    const feitas = tarefas.filter((t) => t.status === 'feito')
    setTarefas((l) => l.filter((t) => t.status !== 'feito'))
    const resultados = await Promise.allSettled(feitas.map((t) => excluirTarefa(t.id)))
    if (resultados.some((r) => r.status === 'rejected'))
      avisar('Algumas não foram apagadas. Recarregue a página.', 'erro')
  }

  const tarefaArrastada = tarefas?.find((t) => t.id === arrastando)
  const total = tarefas?.length ?? 0
  const feitas = tarefas?.filter((t) => t.status === 'feito').length ?? 0
  const pendentes = total - feitas

  const visiveis = tarefas?.filter((t) => !filtro || t.materia_id === filtro) ?? []

  // O que o Lume sabe daqui (undefined = ainda carregando)
  const contextoLume = { proximoPrazo: proximoPrazoDe(tarefas), pendentes: tarefas ? pendentes : undefined }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Tarefas</h1>
          <p className="text-sm tabular-nums text-muted">
            {feitas} feitas · {pendentes} pendentes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Lume tamanho={44} contexto={contextoLume} />
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setEditando({ status: 'a_fazer', materia_id: filtro })}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-medium text-on-primary"
          >
            <Plus size={17} /> Nova tarefa
          </motion.button>
        </div>
      </div>

      {materias.length > 0 && (
        <ChipsMateria materias={materias} valor={filtro} onMudar={setFiltro} rotuloVazio="Todas" className="mt-4" />
      )}

      {tarefas === null ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensores}
          collisionDetection={closestCorners}
          onDragStart={aoComecar}
          onDragOver={aoPassar}
          onDragEnd={aoSoltar}
          onDragCancel={() => {
            setArrastando(null)
            setTarefas(antesDoArraste.current)
          }}
        >
          {/* Abas só no celular (somem do md pra cima): mostram qual coluna está na tela e levam até ela */}
          <div role="tablist" aria-label="Colunas de tarefas" className="mt-6 flex gap-1 rounded-xl bg-line/35 p-1 md:hidden">
            {COLUNAS.map((col) => (
              <button
                key={col.id}
                role="tab"
                aria-selected={colAtiva === col.id}
                onClick={() => irParaColuna(col.id)}
                className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors ${colAtiva === col.id ? 'bg-card text-fg shadow-sm' : 'text-muted'}`}
              >
                {col.nome}
                <span className="text-xs tabular-nums text-muted">
                  {visiveis.filter((t) => t.status === col.id).length}
                </span>
              </button>
            ))}
          </div>

          {/* No celular as colunas rolam pro lado; no computador ficam lado a lado */}
          <div ref={faixaRef} className="-mx-4 mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:mt-6 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
            {COLUNAS.map((col) => (
              <Coluna
                key={col.id}
                coluna={col}
                tarefas={visiveis.filter((t) => t.status === col.id).sort(porOrdem)}
                materiaPorId={materiaPorId}
                onAbrir={setEditando}
                onCriar={(titulo) => criarRapido(col.id, titulo)}
                onLimpar={filtro ? null : () => setLimparAberto(true)}
                onConcluir={concluir}
                onFocar={focar}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
            {tarefaArrastada && (
              <Cartao t={tarefaArrastada} materia={materiaPorId[tarefaArrastada.materia_id]} flutuando />
            )}
          </DragOverlay>
        </DndContext>
      )}

      <ModalTarefa
        tarefa={editando}
        materias={materias}
        onSalvar={salvarModal}
        onExcluir={excluir}
        onFechar={() => setEditando(null)}
      />
      <Confirmar
        aberto={limparAberto}
        titulo="Apagar as tarefas feitas?"
        texto="Todas as tarefas da coluna Feito vão ser excluídas."
        botao="Apagar"
        perigo
        onConfirmar={limparFeitas}
        onFechar={() => setLimparAberto(false)}
      />
    </div>
  )
}

const VAZIO = {
  a_fazer: 'Escreva o próximo passo no campo abaixo.',
  fazendo: 'Arraste pra cá o que está estudando, ou use ▶ num cartão.',
  feito: 'Marque ✓ num cartão pra ele vir pra cá.',
}

function Coluna({ coluna, tarefas, materiaPorId, onAbrir, onCriar, onLimpar, onConcluir, onFocar }) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id })
  const [texto, setTexto] = useState('')

  return (
    <section
      ref={setNodeRef}
      data-coluna={coluna.id}
      className={`flex w-[82vw] max-w-sm shrink-0 snap-center flex-col rounded-2xl p-2 transition-colors md:w-auto md:max-w-none ${isOver ? 'bg-primary/8' : 'bg-line/35'}`}
    >
      <header className="flex items-center gap-2 px-2 py-1.5">
        <span className={`h-2.5 w-2.5 rounded-full ${coluna.cor}`} />
        <h2 className="text-sm font-semibold">{coluna.nome}</h2>
        <span className="text-xs tabular-nums text-muted">{tarefas.length}</span>
        {coluna.id === 'feito' && onLimpar && tarefas.length > 0 && (
          <button onClick={onLimpar} className="ml-auto text-xs font-medium text-muted hover:text-danger">
            Limpar
          </button>
        )}
      </header>

      <SortableContext items={tarefas.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-16 flex-1 flex-col gap-2 p-1">
          {tarefas.map((t) => (
            <CartaoArrastavel
              key={t.id}
              t={t}
              materia={materiaPorId[t.materia_id]}
              onAbrir={onAbrir}
              onConcluir={onConcluir}
              onFocar={onFocar}
            />
          ))}
          {tarefas.length === 0 && <p className="px-2 py-3 text-xs text-muted">{VAZIO[coluna.id]}</p>}
        </div>
      </SortableContext>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (texto.trim()) onCriar(texto.trim())
          setTexto('')
        }}
        className="p-1"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="+ Adicionar tarefa"
          className="w-full rounded-xl bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted focus:bg-card focus:ring-2 focus:ring-primary/30"
        />
      </form>
    </section>
  )
}

function CartaoArrastavel({ t, materia, onAbrir, onConcluir, onFocar }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: t.id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => onAbrir(t)}
      className={`touch-manipulation ${isDragging ? 'opacity-40' : ''}`}
    >
      <Cartao t={t} materia={materia} onConcluir={onConcluir} onFocar={onFocar} />
    </div>
  )
}

// Impede que o clique no botão abra o modal ou comece a arrastar o cartão
const parar = (e) => e.stopPropagation()
const semArrastar = { onClick: parar, onMouseDown: parar, onTouchStart: parar, onKeyDown: parar }

function Cartao({ t, materia, flutuando, onConcluir, onFocar }) {
  const feito = t.status === 'feito'
  const dias = t.prazo ? diasAte(t.prazo) : null
  const corPrazo = feito ? 'text-muted' : dias < 0 ? 'text-danger' : dias === 0 ? 'text-warning' : 'text-muted'
  const prio = PRIORIDADES[t.prioridade]

  return (
    <div
      className={`cursor-grab rounded-xl border border-line bg-card p-3 ${flutuando ? 'sombra rotate-1 scale-[1.03] cursor-grabbing' : 'chegou transition-colors hover:border-muted/40'}`}
    >
      <p className={`text-sm font-medium ${feito ? 'text-muted line-through' : ''}`}>{t.titulo}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {t.prioridade !== 'media' && (
          <span className={`flex items-center gap-1 ${prio.cor}`}>
            <Flag size={12} fill="currentColor" /> {prio.nome}
          </span>
        )}
        {t.prazo && (
          <span className={`flex items-center gap-1 ${corPrazo}`}>
            <CalendarDays size={12} />{' '}
            {/* Tarefa feita mostra a data normal; "atrasada" só faz sentido pra quem ainda está pendente */}
            {feito
              ? new Date(t.prazo + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
              : textoPrazo(t.prazo)}
          </span>
        )}
        {materia && (
          <span className="flex min-w-0 items-center gap-1 text-muted">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: materia.cor }} />
            <span className="truncate">{materia.nome}</span>
          </span>
        )}
      </div>
      {!feito && onConcluir && (
        <div className="mt-2 flex w-fit gap-1" {...semArrastar}>
          <button
            onClick={() => onFocar(t)}
            className="flex items-center gap-1 rounded-lg bg-primary/12 px-2.5 py-1.5 text-xs font-medium text-primary"
          >
            <Play size={12} /> Focar
          </button>
          <button
            onClick={() => onConcluir(t)}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted hover:bg-success/12 hover:text-success"
          >
            <Check size={12} /> Concluir
          </button>
        </div>
      )}
    </div>
  )
}

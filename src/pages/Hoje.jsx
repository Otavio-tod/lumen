import { useEffect, useMemo, useReducer, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CheckSquare, CalendarClock, NotebookPen, Flame, ChevronRight, Check} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  ultimaNota,
  listarTarefas,
  atualizarTarefa,
  criarTarefa,
  listarMaterias,
  listarEventos,
  listarSessoes,
  contarFlashcardsParaHoje,
  totalMinutosEstudo,
} from '../lib/dados'
import { calcularNivel } from '../utils/xp'
import { minutosPorDia, minutosNaSemana, sequencia, formatarMinutos } from '../lib/estudo'
import { ler } from '../lib/armazenamento'
import { EVENTO_TAREFA, avisarLume, proximoPrazoDe } from '../lib/lumeFrases'
import { tempoRelativo, textoPrazo, diasAte, hojeISO, somarDias, chaveDia, TIPOS_EVENTO } from '../lib/formato'
import { Skeleton } from '../components/Skeleton'
import { usePomodoro } from '../context/PomodoroContext'
import { ProximoPasso, PrimeirosPassos, EstanteMaterias, SemanaDeLuz, MetaSemanal} from '../components/PainelInicio'
import { useGuardado } from '../lib/guardado'
import { Lume } from '../components/Lume'

function saudacao() {
  const hora = new Date().getHours()
  if (hora < 12) return 'Bom dia'
  if (hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

const lista = { mostrar: { transition: { staggerChildren: 0.06 } } }
const entrada = {
  escondido: { opacity: 0, y: 12 },
  mostrar: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 28 } },
}

export default function Hoje() {
  const { user } = useAuth()
  const avisar = useToast()
  const navegar = useNavigate()
  const [ultima, setUltima] = useGuardado('ultima', undefined) // undefined = carregando
  const [tarefas, setTarefas] = useGuardado('tarefas', null)
  const [eventos, setEventos] = useGuardado('hoje:eventos', null)
  const [estudo, setEstudo] = useGuardado('hoje:estudo', null)
  const [revisar, setRevisar] = useGuardado('hoje:revisar', 0)
  const [xp, setXp] = useGuardado('hoje:xp', null) // null = carregando, false = erro, objeto = {nivel, xpNoNivel, xpParaProximo}
  const [materias, setMaterias] = useGuardado('materias', null)
  const pomo = usePomodoro()
  const [novaTarefa, setNovaTarefa] = useState('')
  const [, atualizarMeta] = useReducer((n) => n + 1, 0) // só pra redesenhar quando a meta muda

  // Mudou a meta semanal na barra? O brilho do Lume depende dela
  useEffect(() => {
    window.addEventListener('lumen:meta', atualizarMeta)
    return () => window.removeEventListener('lumen:meta', atualizarMeta)
  }, [])

  useEffect(() => {
    const hoje = hojeISO()
    listarSessoes(new Date(somarDias(hoje, -60) + 'T00:00').toISOString())
      .then((ss) => {
        const porDia = minutosPorDia(ss)
        setEstudo({ seq: sequencia(porDia), hoje: porDia[hoje] || 0, porDia })
      })
      .catch(() => setEstudo((v) => v ?? { seq: 0, hoje: 0, porDia: {} }))
    // Nível e XP de todo o histórico (não só da semana). Se falhar, esconde só o XP.
    totalMinutosEstudo()
      .then((minutos) => setXp(calcularNivel(minutos)))
      .catch(() => setXp(false))
    contarFlashcardsParaHoje(hoje)
      .then(setRevisar)
      .catch(() => {})
    listarMaterias()
      .then(setMaterias)
      .catch(() => {})
    ultimaNota()
      .then(setUltima)
      .catch(() => setUltima((v) => v ?? null))
    listarTarefas()
      .then(setTarefas)
      .catch(() => setTarefas((v) => v ?? []))
    listarEventos(new Date(hoje + 'T00:00').toISOString(), new Date(somarDias(hoje, 15) + 'T00:00').toISOString())
      .then(setEventos)
      .catch(() => setEventos((v) => v ?? []))
  }, [])

  // Atrasadas + de hoje
  const deHoje = useMemo(
    () =>
      tarefas
        ?.filter((t) => t.status !== 'feito' && t.prazo && diasAte(t.prazo) <= 0)
        .sort((a, b) => a.prazo.localeCompare(b.prazo)),
    [tarefas],
  )

  // Eventos e prazos dos próximos 14 dias
  const proximos = useMemo(() => {
    if (!tarefas || !eventos) return null
    const ev = eventos.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      dia: chaveDia(e.inicio),
      emoji: TIPOS_EVENTO[e.tipo].emoji,
      ir: '/calendario',
    }))
    const ta = tarefas
      .filter((t) => t.status !== 'feito' && t.prazo && diasAte(t.prazo) > 0 && diasAte(t.prazo) <= 14)
      .map((t) => ({ id: t.id, titulo: t.titulo, dia: t.prazo, emoji: '☐', ir: '/tarefas' }))
    return [...ev, ...ta].sort((a, b) => a.dia.localeCompare(b.dia)).slice(0, 5)
  }, [tarefas, eventos])

  async function concluir(t) {
    setTarefas((l) => l.map((x) => (x.id === t.id ? { ...x, status: 'feito' } : x)))
    try {
      await atualizarTarefa(t.id, { status: 'feito', ordem: Date.now() / 1000 })
      avisar('Tarefa concluída! 🎉', 'sucesso')
      avisarLume(EVENTO_TAREFA)
    } catch {
      setTarefas((l) => l.map((x) => (x.id === t.id ? t : x)))
      avisar('Não consegui salvar', 'erro')
    }
  }

  // Ação rápida: cria uma tarefa com prazo pra hoje, sem abrir modal
  async function adicionarHoje(e) {
    e.preventDefault()
    const titulo = novaTarefa.trim()
    if (!titulo) return
    setNovaTarefa('')
    try {
      const nova = await criarTarefa({ titulo, status: 'a_fazer', prazo: hojeISO(), ordem: Date.now() / 1000 })
      setTarefas((l) => [...(l || []), nova])
    } catch {
      setNovaTarefa(titulo)
      avisar('Não consegui criar a tarefa', 'erro')
    }
  }

  // O que o Lume sabe sobre o seu dia (undefined = ainda carregando, aí ele não fala disso)
  const horasMeta = Number(ler('lumen:meta-semanal', '5')) || 5
  const pctMeta = estudo
    ? Math.min(100, Math.round((minutosNaSemana(estudo.porDia) / (horasMeta * 60)) * 100))
    : undefined
  const contextoLume = {
    proximoPrazo: proximoPrazoDe(tarefas),
    minutosHoje: estudo?.hoje,
    pctMeta,
    pendentes: tarefas ? tarefas.filter((t) => t.status !== 'feito').length : undefined,
  }

  const corDaMateria = Object.fromEntries((materias || []).map((m) => [m.id, m.cor]))

  const pomoAtivo = pomo.rodando || pomo.restanteMs < pomo.totalMs

  function focar(materiaId) {
    // Com um Pomodoro em andamento, não troca a matéria
    if (pomoAtivo) avisar('Já tem um Pomodoro em andamento', 'info')
    else pomo.escolherMateria(materiaId || null)
    navegar('/foco')
  }

  const carregado = materias !== null && tarefas !== null && estudo !== null && ultima !== undefined

  // Escolhe a sugestão mais urgente
  function proximoPasso() {
    const urgente = deHoje?.[0]
    const andamento = tarefas.find((t) => t.status === 'fazendo')
    const pendente = tarefas.find((t) => t.status !== 'feito')
    const focarTarefa = (t, texto) => ({ titulo: t.titulo, texto, botao: 'Focar nisso', acao: () => focar(t.materia_id) })
    if (pomoAtivo) return { titulo: 'Seu foco está em andamento', texto: 'Volte para o relógio.', botao: 'Voltar ao foco', para: '/foco' }
    if (revisar > 0)
      return {
        titulo: `${revisar} ${revisar === 1 ? 'flashcard para revisar' : 'flashcards para revisar'}`,
        texto: 'Revisar agora fixa o que você estudou.',
        botao: 'Revisar agora',
        para: '/flashcards',
      }
    if (urgente) return focarTarefa(urgente, `Prazo ${textoPrazo(urgente.prazo)}.`)
    if (andamento) return focarTarefa(andamento, 'Você já começou. Continue de onde parou.')
    if (ultima) return { titulo: 'Continuar sua última nota', texto: `"${ultima.titulo || 'Sem título'}" — editada ${tempoRelativo(ultima.atualizado_em)}.`, botao: 'Abrir nota', para: `/notas/${ultima.id}` }
    if (materias.length === 0)
      return { titulo: 'O que você está estudando?', texto: 'Crie sua primeira matéria para organizar o resto.', botao: 'Criar matéria', para: '/materias' }
    if (pendente) return focarTarefa(pendente, 'Um bloco de foco já tira isso do papel.')
    return { titulo: 'Tudo em dia', texto: 'Que tal um bloco de estudo livre?', botao: 'Abrir o foco', para: '/foco' }
  }

  const textoData = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const nome = user?.user_metadata?.nome

  return (
    <div>
            <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted first-letter:uppercase">{textoData}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {saudacao()}
            {nome ? `, ${nome}` : ''}
          </h1>
        </div>
        <Lume tamanho={96} brilho={pctMeta === undefined ? undefined : pctMeta / 100} contexto={contextoLume} />
      </div>

      {carregado ? (
        <>
          <ProximoPasso passo={proximoPasso()} />
          <PrimeirosPassos
            passos={[
              { nome: 'Criar uma matéria', dica: 'A base de tudo', para: '/materias', feito: materias.length > 0 },
              { nome: 'Anotar uma tarefa', dica: 'Um passo pequeno', para: '/tarefas', feito: tarefas.length > 0 },
              { nome: 'Escrever uma nota', dica: 'Com suas palavras', para: '/notas', feito: Boolean(ultima) },
              { nome: 'Fazer um foco', dica: 'Acende sua primeira luz', para: '/foco', feito: Object.keys(estudo.porDia).length > 0 },
            ]}
          />
          <EstanteMaterias materias={materias} tarefas={tarefas} onFocar={focar} />
        </>
      ) : (
        <Skeleton className="mt-6 h-40" />
      )}

      {/* grid-cols-1: sem isso, no celular a coluna estica até caber o título inteiro e a página desliza de lado */}
      <motion.div variants={lista} initial={false} animate="mostrar" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Cartao titulo="Tarefas de hoje" Icone={CheckSquare} cor="text-primary bg-primary/12" link="/tarefas">
          {deHoje === undefined ? (
            <Carregando />
          ) : deHoje.length === 0 ? (
            <p className="text-sm text-muted">Dia livre. Quer planejar um passo pequeno?</p>
          ) : (
            <ul className="space-y-1">
              <AnimatePresence initial={false}>
                {deHoje.slice(0, 5).map((t) => (
                  <motion.li key={t.id} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-2.5">
                    <motion.button
                      whileTap={{ scale: 0.8 }}
                      onClick={() => concluir(t)}
                      className="group flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-muted/50 hover:border-success"
                      aria-label={'Concluir ' + t.titulo}
                    >
                      <Check size={12} className="text-success opacity-0 group-hover:opacity-100" />
                    </motion.button>
                    {corDaMateria[t.materia_id] && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: corDaMateria[t.materia_id] }}
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm">{t.titulo}</span>
                    <span className={`shrink-0 text-xs ${diasAte(t.prazo) < 0 ? 'text-danger' : 'text-warning'}`}>
                      {textoPrazo(t.prazo)}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <form onSubmit={adicionarHoje} className="mt-3">
            <input
              value={novaTarefa}
              onChange={(e) => setNovaTarefa(e.target.value)}
              placeholder="+ Tarefa para hoje (Enter)"
              aria-label="Nova tarefa para hoje"
              className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-primary"
            />
          </form>
        </Cartao>

        <Cartao titulo="Próximos prazos" Icone={CalendarClock} cor="text-warning bg-warning/12" link="/calendario">
          {proximos === null ? (
            <Carregando />
          ) : proximos.length === 0 ? (
            <div>
              <p className="text-sm text-muted">Nada nas próximas 2 semanas.</p>
              <Link to="/calendario" className="mt-2 inline-block text-sm font-medium text-primary">
                Marcar prova ou entrega →
              </Link>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {proximos.map((p) => (
                <li key={p.id}>
                  <button onClick={() => navegar(p.ir)} className="flex w-full items-center gap-2 text-left text-sm">
                    <span>{p.emoji}</span>
                    <span className="min-w-0 flex-1 truncate">{p.titulo}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted">{textoPrazo(p.dia)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao
          titulo="Última nota"
          Icone={NotebookPen}
          cor="text-accent bg-accent/15"
          link={ultima ? `/notas/${ultima.id}` : '/notas'}
        >
          {ultima === undefined ? (
            <Carregando />
          ) : ultima ? (
            <button onClick={() => navegar(`/notas/${ultima.id}`)} className="w-full text-left">
              <p className="truncate font-medium">{ultima.titulo || 'Sem título'}</p>
              <p className="text-xs text-muted">editada {tempoRelativo(ultima.atualizado_em)}</p>
            </button>
          ) : (
            <Link to="/notas" className="text-sm text-primary">
              Criar minha primeira nota →
            </Link>
          )}
        </Cartao>

        <Cartao titulo="Sequência de estudo" Icone={Flame} cor="text-danger bg-danger/12" link="/foco">
          {estudo === null ? (
            <Carregando />
          ) : (
            <div>
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                {estudo.seq} {estudo.seq === 1 ? 'dia' : 'dias'}
              </p>
              <p className="text-sm text-muted">
                {estudo.hoje ? `Hoje: ${formatarMinutos(estudo.hoje)} de foco` : 'Ainda sem foco hoje'}
              </p>
              <SemanaDeLuz porDia={estudo.porDia} />
              <MetaSemanal porDia={estudo.porDia} />
              <Link
                to="/foco"
                className="mt-3 mr-2 inline-block rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-on-primary"
              >
                Começar foco
              </Link>
              {revisar > 0 && (
                <Link
                  to="/flashcards"
                  className="mt-3 inline-block rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent"
                >
                  🧠 {revisar} {revisar === 1 ? 'flashcard' : 'flashcards'} pra revisar
                </Link>
              )}
            </div>
          )}
        </Cartao>

        {/* Nível e progresso de XP. null = ainda carregando, false = deu erro: não mostra nível falso. */}
        {xp !== null && xp !== false && (
          <Cartao titulo="Nível" Icone={Flame} cor="text-accent bg-accent/15" link="/foco">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted">Nível {xp.nivel}</p>
                <span className="text-xs font-medium text-primary">
                  {xp.xpNoNivel} / {xp.xpParaProximo} XP
                </span>
              </div>
              <div className="w-full bg-line/60 rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full"
                  style={{
                    width: `${Math.min(100, Math.round((xp.xpNoNivel / xp.xpParaProximo) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-xs text-muted">
                Faltam {xp.xpParaProximo - xp.xpNoNivel} XP para o próximo nível
              </p>
            </div>
          </Cartao>
        )}
      </motion.div>
    </div>
  )
}

function Cartao({ titulo, Icone, cor, link, children }) {
  return (
    <motion.div variants={entrada} className="sombra rounded-2xl border border-line bg-card p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${cor}`}>
          <Icone size={18} />
        </div>
        <h2 className="flex-1 font-medium">{titulo}</h2>
        {link && (
          <Link
            to={link}
            className="rounded-lg p-1 text-muted hover:bg-line/60 hover:text-fg"
            aria-label={'Abrir ' + titulo}
          >
            <ChevronRight size={18} />
          </Link>
        )}
      </div>
      {children}
    </motion.div>
  )
}

function Carregando() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  )
}

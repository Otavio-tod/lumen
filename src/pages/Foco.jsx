import { useEffect, useMemo } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Play, Pause, Square, Flame, Clock, CalendarDays, Check } from 'lucide-react'
import { usePomodoro, formatarRelogio } from '../context/PomodoroContext'
import { listarSessoes, listarMaterias, listarTarefas, atualizarTarefa } from '../lib/dados'
import { minutosPorDia, sequencia, formatarMinutos } from '../lib/estudo'
import { hojeISO, somarDias, chaveDia } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { Skeleton } from '../components/Skeleton'
import { ChipsMateria } from '../components/ChipsMateria'
import { useGuardado } from '../lib/guardado'
import { Lume } from '../components/Lume'
import { EVENTO_TAREFA, avisarLume } from '../lib/lumeFrases'

const SEMANAS = 18
const R = 110
const VOLTA = 2 * Math.PI * R
const DURACOES = [
  [25, 5],
  [50, 10],
  [15, 3],
  [45, 15],
]

export default function Foco() {
  const pomo = usePomodoro()
  const [materias, setMaterias] = useGuardado('materias', [])
  const [sessoes, setSessoes] = useGuardado('foco:sessoes', null)

  useEffect(() => {
    listarMaterias()
      .then(setMaterias)
      .catch(() => {})
    const carregar = () => {
      const desde = new Date(somarDias(hojeISO(), -SEMANAS * 7) + 'T00:00').toISOString()
      listarSessoes(desde)
        .then(setSessoes)
        .catch(() => setSessoes((v) => v ?? []))
    }
    carregar()
    window.addEventListener('lumen:sessao', carregar) // recarrega quando um Pomodoro termina
    return () => window.removeEventListener('lumen:sessao', carregar)
  }, [])

  // Quanto você estudou hoje, pro Lume comentar (undefined = ainda carregando)
  const minutosHoje = useMemo(() => (sessoes ? minutosPorDia(sessoes)[hojeISO()] || 0 : undefined), [sessoes])

  const progresso = 1 - pomo.restanteMs / pomo.totalMs
  const ativo = pomo.rodando || pomo.restanteMs < pomo.totalMs
  const corFase = pomo.fase === 'foco' ? 'var(--primary)' : 'var(--success)'

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Foco</h1>
        <Lume tamanho={56} contexto={{ minutosHoje }} />
      </div>

      <div className="sombra mt-6 flex flex-col items-center rounded-3xl border border-line bg-card px-4 py-8">
        <div className="relative">
          <svg width="260" height="260" viewBox="0 0 260 260" className="-rotate-90">
            <circle cx="130" cy="130" r={R} fill="none" stroke="var(--line)" strokeWidth="10" />
            <circle
              cx="130"
              cy="130"
              r={R}
              fill="none"
              stroke={corFase}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={VOLTA}
              strokeDashoffset={VOLTA * (1 - progresso)}
              style={{ transition: 'stroke-dashoffset 0.5s linear, stroke 0.3s' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-medium" style={{ color: corFase }}>
              {pomo.fase === 'foco' ? 'Foco' : 'Pausa'}
            </span>
            <span className="text-6xl font-semibold tabular-nums tracking-tight">
              {formatarRelogio(pomo.restanteMs)}
            </span>
            <span className="mt-1 text-xs text-muted">
              {pomo.ciclos} {pomo.ciclos === 1 ? 'ciclo concluído' : 'ciclos concluídos'}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={pomo.rodando ? pomo.pausar : pomo.iniciar}
            className="flex items-center gap-2 rounded-2xl px-6 py-3 font-medium text-on-primary"
            style={{ backgroundColor: corFase }}
          >
            {pomo.rodando ? <Pause size={18} /> : <Play size={18} />}
            {pomo.rodando ? 'Pausar' : ativo ? 'Continuar' : 'Começar'}
          </motion.button>
          {ativo && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.92 }}
              onClick={pomo.encerrar}
              className="flex items-center gap-2 rounded-2xl bg-line/70 px-4 py-3 text-sm font-medium"
              title={pomo.fase === 'foco' ? 'Para e salva os minutos já estudados' : 'Pula a pausa'}
            >
              <Square size={15} /> {pomo.fase === 'foco' ? 'Encerrar' : 'Pular pausa'}
            </motion.button>
          )}
        </div>

        <ChipsMateria
          materias={materias}
          valor={pomo.materia_id}
          onMudar={pomo.escolherMateria}
          rotuloVazio="Sem matéria"
          className="mt-6 max-w-md justify-center"
        />
        <div className="mt-3 flex flex-wrap justify-center gap-1 rounded-xl bg-bg p-1" role="group" aria-label="Duração">
          {DURACOES.map(([foco, pausa]) => (
            <button
              key={foco}
              disabled={ativo}
              aria-pressed={pomo.focoMin === foco}
              onClick={() => pomo.configurar(foco, pausa)}
              title={`${foco} min de foco, ${pausa} de pausa`}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums disabled:opacity-50 ${
                pomo.focoMin === foco ? 'sombra bg-card text-fg' : 'text-muted'
              }`}
            >
              {foco}/{pausa}
            </button>
          ))}
        </div>
      </div>

      <TarefasDoFoco materiaId={pomo.materia_id} />

      <Estatisticas sessoes={sessoes} materias={materias} />
    </div>
  )
}

// Tarefas pendentes da matéria escolhida (sem matéria: as que estão em "Fazendo")
function TarefasDoFoco({ materiaId }) {
  const avisar = useToast()
  const [tarefas, setTarefas] = useGuardado('tarefas', null)

  useEffect(() => {
    listarTarefas()
      .then(setTarefas)
      .catch(() => setTarefas((v) => v ?? []))
  }, [])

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

  if (!tarefas) return null
  const lista = tarefas.filter(
    (t) => t.status !== 'feito' && (materiaId ? t.materia_id === materiaId : t.status === 'fazendo'),
  )

  return (
    <div className="sombra mt-4 rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">{materiaId ? 'Pendentes desta matéria' : 'Em andamento'}</h2>
        <Link to="/tarefas" className="text-sm font-medium text-primary">
          Ver tarefas →
        </Link>
      </div>
      {lista.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Nada pendente aqui. Crie uma tarefa pra saber o que estudar.</p>
      ) : (
        <ul className="mt-3 space-y-2 max-md:space-y-3">
          {lista.slice(0, 4).map((t) => (
            <li key={t.id} className="flex items-center gap-2.5 text-sm">
              {/* No celular o círculo continua com 20 px, mas o 'before' aumenta a área que reage ao toque (≈40×36 px) */}
              <button
                onClick={() => concluir(t)}
                className="group relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-muted/50 hover:border-success max-md:before:absolute max-md:before:-inset-x-3 max-md:before:-inset-y-2.5"
                aria-label={'Concluir ' + t.titulo}
              >
                <Check size={12} className="text-success opacity-0 group-hover:opacity-100" />
              </button>
              <span className="min-w-0 flex-1 truncate">{t.titulo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Estatisticas({ sessoes, materias }) {
  const hoje = hojeISO()
  const dados = useMemo(() => {
    if (!sessoes) return null
    const porDia = minutosPorDia(sessoes)
    const inicioSemana = somarDias(hoje, -new Date(hoje + 'T12:00').getDay())
    const daSemana = sessoes.filter((s) => chaveDia(s.inicio) >= inicioSemana)
    const porMateria = {}
    for (const s of daSemana) porMateria[s.materia_id || ''] = (porMateria[s.materia_id || ''] || 0) + s.duracao_min
    const barras = Object.entries(porMateria)
      .map(([id, min]) => ({ id, min, materia: materias.find((m) => m.id === id) }))
      .sort((a, b) => b.min - a.min)
    return {
      porDia,
      hoje: porDia[hoje] || 0,
      semana: daSemana.reduce((t, s) => t + s.duracao_min, 0),
      seq: sequencia(porDia),
      barras,
      maior: Math.max(1, ...barras.map((b) => b.min)),
    }
  }, [sessoes, materias, hoje])

  if (!dados) return <Skeleton className="mt-6 h-48" />

  // Mapa de dias (estilo GitHub): colunas = semanas, linhas = dias da semana
  const inicioMapa = somarDias(hoje, -new Date(hoje + 'T12:00').getDay() - (SEMANAS - 1) * 7)
  const semanas = Array.from({ length: SEMANAS }, (_, s) =>
    Array.from({ length: 7 }, (_, d) => somarDias(inicioMapa, s * 7 + d)),
  )
  const nivel = (min) =>
    !min
      ? 'bg-line/70'
      : min < 25
        ? 'bg-primary/25'
        : min < 60
          ? 'bg-primary/50'
          : min < 120
            ? 'bg-primary/75'
            : 'bg-primary'

  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Numero Icone={Clock} rotulo="Hoje" valor={formatarMinutos(dados.hoje)} />
        <Numero Icone={CalendarDays} rotulo="Esta semana" valor={formatarMinutos(dados.semana)} />
        <Numero
          Icone={Flame}
          rotulo="Sequência"
          valor={`${dados.seq} ${dados.seq === 1 ? 'dia' : 'dias'}`}
          destaque={dados.seq > 0}
        />
      </div>

      <div className="sombra rounded-2xl border border-line bg-card p-5">
        <h2 className="font-medium">Horas por matéria (esta semana)</h2>
        {dados.barras.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Nenhum foco nesta semana ainda. Escolha uma matéria acima e aperte Começar.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {dados.barras.map((b, i) => (
              <div key={b.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{b.materia ? `${b.materia.emoji} ${b.materia.nome}` : 'Sem matéria'}</span>
                  <span className="tabular-nums text-muted">{formatarMinutos(b.min)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-line/70">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: b.min / dados.maior }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20, delay: i * 0.05 }}
                    className="h-full origin-left rounded-full"
                    style={{ backgroundColor: b.materia?.cor || 'var(--muted)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="sombra rounded-2xl border border-line bg-card p-5">
        <h2 className="font-medium">Dias estudados</h2>
        <div className="mt-4 overflow-x-auto">
          <div className="flex w-max gap-1">
            {semanas.map((semana, i) => (
              <div key={i} className="flex flex-col gap-1">
                {semana.map((dia) => (
                  <div
                    key={dia}
                    className={`h-3.5 w-3.5 rounded-sm ${dia > hoje ? 'opacity-0' : nivel(dados.porDia[dia])}`}
                    title={`${new Date(dia + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}: ${formatarMinutos(dados.porDia[dia] || 0)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-[11px] text-muted">
          Menos{' '}
          {['bg-line/70', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary'].map((c) => (
            <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />
          ))}{' '}
          Mais
        </div>
      </div>
    </div>
  )
}

function Numero({ Icone, rotulo, valor, destaque }) {
  return (
    <div className="sombra rounded-2xl border border-line bg-card p-4">
      <Icone size={17} className={destaque ? 'text-accent' : 'text-muted'} />
      <p className="mt-2 text-lg font-semibold tabular-nums sm:text-xl">{valor}</p>
      <p className="text-xs text-muted">{rotulo}</p>
    </div>
  )
}

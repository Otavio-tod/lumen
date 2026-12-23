import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, Play, Plus } from 'lucide-react'
import { formatarMinutos } from '../lib/estudo'
import { hojeISO, somarDias } from '../lib/formato'
import { ler, salvar } from '../lib/armazenamento'

// Destaque do topo: uma única sugestão do que fazer agora (âmbar)
export function ProximoPasso({ passo }) {
  const classe =
    'mt-4 inline-flex items-center gap-2 rounded-xl bg-warning px-4 py-2.5 text-sm font-medium text-on-primary'
  const conteudo = (
    <>
      {passo.botao} <ArrowRight size={16} />
    </>
  )
  return (
    <motion.section
      key={passo.titulo}
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      className="sombra relative mt-6 overflow-hidden rounded-3xl border border-warning/30 bg-card p-6"
    >
      {/* A "luz" âmbar do Lumen */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full"
        style={{ background: 'radial-gradient(closest-side, var(--warning), transparent)', opacity: 0.18 }}
      />
      <div className="relative">
        <p className="text-xs font-semibold text-warning">Seu próximo passo</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight  wrap-break-word">{passo.titulo}</h2>
        <p className="mt-1 text-sm text-muted">{passo.texto}</p>
        {passo.para ? (
          <Link to={passo.para} className={classe}>
            {conteudo}
          </Link>
        ) : (
          <button onClick={passo.acao} className={classe}>
            {conteudo}
          </button>
        )}
      </div>
    </motion.section>
  )
}

// Guia de começo: some sozinho quando tudo foi feito
export function PrimeirosPassos({ passos }) {
  const feitos = passos.filter((p) => p.feito).length
  if (feitos === passos.length) return null
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between">
        <h2 className="font-medium">Acenda o seu Lumen</h2>
        <span className="text-xs tabular-nums text-muted">
          {feitos} de {passos.length}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {passos.map((p) => (
          <Link
            key={p.nome}
            to={p.para}
            className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 transition-colors hover:border-primary"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                p.feito ? 'bg-accent/15 text-accent' : 'border-2 border-dashed border-muted/50'
              }`}
            >
              {p.feito && <Check size={14} />}
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-medium ${p.feito ? 'text-muted line-through' : ''}`}>{p.nome}</span>
              <span className="block text-xs text-muted">{p.dica}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function EstanteMaterias({ materias, tarefas, onFocar }) {
  if (materias.length === 0) return null
  return (
    <section className="mt-6">
      <h2 className="font-medium">Suas matérias</h2>
      {/* A faixa que rola corta tudo que passa da borda, inclusive a sombra dos cards (ela desce uns 38 px).
            Por isso tem folga em cima e embaixo (pt/pb) e uma margem negativa igual, pra não mudar o espaçamento da página. */}
      <div className="-mx-4 -mb-8 mt-1 flex gap-3 overflow-x-auto px-4 pb-10 pt-2 md:-mx-3 md:px-3">
        {materias.map((m) => {
          const pendentes = tarefas.filter((t) => t.materia_id === m.id && t.status !== 'feito').length
          return (
            <motion.div
              key={m.id}
              whileHover={{ y: -3 }}
              className="sombra flex w-44 shrink-0 flex-col rounded-2xl border border-line bg-card p-4 transition-colors hover:border-primary/40"
              style={{ borderTop: `3px solid ${m.cor}` }}
            >
              <Link to={`/notas?materia=${m.id}`} className="block">
                <span className="text-2xl">{m.emoji}</span>
                <span className="mt-2 block truncate text-sm font-medium">{m.nome}</span>
                <span className="block text-xs tabular-nums text-muted">
                  {pendentes} {pendentes === 1 ? 'pendente' : 'pendentes'}
                </span>
              </Link>
              <button
                onClick={() => onFocar(m.id)}
                className="mt-3 flex items-center justify-center gap-1 rounded-lg bg-primary/12 py-1.5 text-xs font-medium text-primary max-md:min-h-10"
              >
                <Play size={12} /> Focar
              </button>
            </motion.div>
          )
        })}
        <Link
          to="/materias"
          className="flex w-32 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-muted/50 text-xs font-medium text-muted hover:border-primary hover:text-primary"
        >
          <Plus size={18} /> Matéria
        </Link>
      </div>
    </section>
  )
}

// Os últimos 7 dias como lâmpadas: acendem quando teve foco
export function SemanaDeLuz({ porDia }) {
  const hoje = hojeISO()
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i - 6))
  return (
    <div className="mt-3 flex justify-between">
      {dias.map((dia) => {
        const min = porDia[dia] || 0
        return (
          <div key={dia} className="flex flex-col items-center gap-1" title={formatarMinutos(min)}>
            <span
              className={`h-6 w-6 rounded-full ${min ? 'bg-accent' : 'border border-line bg-bg'}`}
              style={min ? { boxShadow: '0 0 12px var(--accent)' } : undefined}
            />
            <span className={`text-[11px] uppercase ${dia === hoje ? 'font-semibold text-fg' : 'text-muted'}`}>
              {new Date(dia + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'narrow' })}
            </span>
          </div>
        )
      })}
    </div>
  )
}// Meta da semana (de segunda até hoje)
export function MetaSemanal({ porDia }) {
  const [horas, setHoras] = useState(() => Number(ler('lumen:meta-semanal', '5')) || 5)

  const hoje = hojeISO()
  // getDay(): domingo = 0. Esta conta faz segunda = 0 e domingo = 6
  const diasDesdeSegunda = (new Date(hoje + 'T12:00').getDay() + 6) % 7
  let minutos = 0
  for (let i = 0; i <= diasDesdeSegunda; i++) {
    minutos += porDia[somarDias(hoje, -i)] || 0
  }
  const porcento = Math.min(100, Math.round((minutos / (horas * 60)) * 100))

  function mudarMeta(e) {
    setHoras(Number(e.target.value))
    salvar('lumen:meta-semanal', e.target.value)
    window.dispatchEvent(new Event('lumen:meta')) // avisa o Lume, que usa a meta pro brilho
  }

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted">{formatarMinutos(minutos)} nesta semana</span>
        <label className="text-muted">
          Meta:{' '}
          <select value={horas} onChange={mudarMeta} className="rounded-lg border border-line bg-bg px-1 py-0.5 text-fg">
            {[2, 3, 5, 7, 10, 15, 20].map((h) => (
              <option key={h} value={h}>{h}h</option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${porcento}%` }} />
      </div>
      <p className="mt-1 text-xs text-muted">
        {porcento >= 100 ? 'Meta da semana batida! 🎉' : `${porcento}% da meta`}
      </p>
    </div>
  )
}

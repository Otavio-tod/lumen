import { motion } from 'motion/react'

// Peças de formulário reaproveitadas nos modais
export const classeCampo =
  'w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15'

export function Rotulo({ children }) {
  return <p className="mb-1.5 mt-4 text-xs font-medium text-muted">{children}</p>
}

// Botões lado a lado (estilo iOS). opcoes = [[valor, texto], ...]
export function Segmentado({ id, valor, opcoes, onMudar }) {
  return (
    <div className="flex rounded-xl bg-line/60 p-1">
      {opcoes.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          onClick={() => onMudar(v)}
          className="relative flex-1 rounded-lg py-1.5 text-xs font-medium"
        >
          {valor === v && (
            <motion.span
              layoutId={id}
              className="sombra absolute inset-0 rounded-lg bg-card"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <span className="relative">{texto}</span>
        </button>
      ))}
    </div>
  )
}

export function SeletorMateria({ materias, valor, onMudar }) {
  return (
    <select value={valor || ''} onChange={(e) => onMudar(e.target.value || null)} className={classeCampo}>
      <option value="">Sem matéria</option>
      {materias.map((m) => (
        <option key={m.id} value={m.id}>
          {m.emoji} {m.nome}
        </option>
      ))}
    </select>
  )
}

// Rodapé com Excluir (pede 2 cliques), Cancelar e Salvar
export function RodapeModal({ podeExcluir, confirmandoExclusao, onExcluir, onCancelar, podeSalvar }) {
  return (
    <div className="mt-6 flex items-center gap-2">
      {podeExcluir && (
        <button
          type="button"
          onClick={onExcluir}
          className="rounded-xl px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10"
        >
          {confirmandoExclusao ? 'Clique de novo pra excluir' : 'Excluir'}
        </button>
      )}
      <button
        type="button"
        onClick={onCancelar}
        className="ml-auto rounded-xl px-4 py-2 text-sm font-medium hover:bg-line/60"
      >
        Cancelar
      </button>
      <button
        disabled={!podeSalvar}
        className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-50"
      >
        Salvar
      </button>
    </div>
  )
}

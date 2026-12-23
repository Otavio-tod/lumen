// Botões de matéria: escolhe com 1 clique (usado em Tarefas e Foco)
export function ChipsMateria({ materias, valor, onMudar, rotuloVazio, className = '' }) {
  const opcoes = [{ id: null, nome: rotuloVazio }, ...materias]
  return (
    <div className={`flex flex-wrap gap-2 ${className}`} role="group" aria-label="Matéria">
      {opcoes.map((m) => {
        const ativo = (valor || null) === m.id
        return (
          <button
            key={m.id ?? 'vazio'}
            type="button"
            aria-pressed={ativo}
            onClick={() => onMudar(m.id)}
            className={`flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors max-md:min-h-10 ${
              ativo ? 'border-primary bg-primary/12 text-primary' : 'border-line bg-card text-muted hover:text-fg'
            }`}
          >
            {m.cor && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: m.cor }} />}
            <span className="truncate">{m.nome}</span>
          </button>
        )
      })}
    </div>
  )
}

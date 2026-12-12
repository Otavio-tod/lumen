import { Link } from 'react-router-dom'
import { useNotificacoes } from '../context/NotificacoesContext'
import { hojeISO, textoPrazo } from '../lib/formato'
import { SkeletonPagina } from '../components/Skeleton'

export default function Notificacoes() {
  const { itens, falhou, marcar } = useNotificacoes()

  if (falhou) return <p className="text-sm text-danger">Não consegui carregar as notificações.</p>
  if (!itens) return <SkeletonPagina />

  const hoje = hojeISO()
  const grupos = [
    ['Atrasados', itens.filter((i) => i.dia < hoje)],
    ['Hoje', itens.filter((i) => i.dia === hoje)],
    ['Próximos 7 dias', itens.filter((i) => i.dia > hoje)],
  ].filter(([, lista]) => lista.length > 0)

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Notificações</h1>

      {grupos.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
          Tudo em dia 🎉
        </p>
      )}

      {grupos.map(([nome, lista]) => (
        <section key={nome} className="mt-6">
          <h2 className="font-semibold">{nome}</h2>
          <ul className="mt-2 space-y-1.5">
            {lista.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5">
                <Link to={i.tipoItem === 'tarefa' ? '/tarefas' : '/calendario'} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="text-lg">{i.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{i.titulo}</span>
                    <span className={`block text-xs ${i.dia < hoje ? 'text-danger' : 'text-muted'}`}>{textoPrazo(i.dia)}</span>
                  </span>
                </Link>
                {i.dia <= hoje && (
                  <span className="ml-auto flex gap-1.5">
                    <button
                      onClick={() => marcar(i, true)}
                      className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium hover:border-success hover:text-success"
                    >
                      ✓ Feito
                    </button>
                    {i.tipoItem === 'evento' && (
                      <button
                        onClick={() => marcar(i, false)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium hover:border-danger hover:text-danger"
                      >
                        ✕ Não feito
                      </button>
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

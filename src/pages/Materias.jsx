import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { listarMaterias, criarMateria, atualizarMateria, excluirMateria, contarNotasPorMateria, listarTarefas, criarTarefa } from '../lib/dados'
import { usePomodoro } from '../context/PomodoroContext'
import { CORES_MATERIA } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { ModalMateria } from '../components/ModalMateria'
import { Confirmar } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { useGuardado } from '../lib/guardado'

// Sugestões pra quem ainda não tem nenhuma matéria
const SUGESTOES = [
  { nome: 'Lógica de Programação', emoji: '💻' },
  { nome: 'Banco de Dados', emoji: '🗄️' },
  { nome: 'Python', emoji: '🐍' },
  { nome: 'Git e GitHub', emoji: '🌐' },
]

export default function Materias() {
  const avisar = useToast()
  const navegar = useNavigate()
  const pomo = usePomodoro()
  const [materias, setMaterias] = useGuardado('materias', null) // null = carregando
  const [contagem, setContagem] = useGuardado('contagem', {})
  const [editando, setEditando] = useState(null) // null = fechado, {} = nova, {...} = editar
  const [apagando, setApagando] = useState(null)
  const [tarefas, setTarefas] = useGuardado('tarefas', [])
  const [anotando, setAnotando] = useState(null) // id da matéria com o campo de tarefa aberto
  const [titulo, setTitulo] = useState('')

  useEffect(() => {
    listarTarefas()
      .then(setTarefas)
      .catch(() => {})
    Promise.all([listarMaterias(), contarNotasPorMateria()])
      .then(([lista, cont]) => {
        setMaterias(lista)
        setContagem(cont)
      })
      .catch(() => {
        setMaterias((v) => v ?? [])
        avisar('Não consegui carregar as matérias', 'erro')
      })
  }, [avisar])

  async function salvar(dados) {
    const original = editando
    setEditando(null)
    try {
      if (original?.id) {
        // Atualização otimista: muda na tela antes de o banco responder
        setMaterias((lista) => lista.map((m) => (m.id === original.id ? { ...m, ...dados } : m)))
        await atualizarMateria(original.id, dados)
      } else {
        const nova = await criarMateria({ ...dados, ordem: materias.length })
        setMaterias((lista) => [...lista, nova])
        avisar(`${dados.emoji} ${dados.nome} criada`, 'sucesso')
      }
    } catch {
      avisar('Não consegui salvar a matéria', 'erro')
    }
  }

  async function criarSugestao(s, i) {
    try {
      const nova = await criarMateria({ ...s, cor: CORES_MATERIA[i % CORES_MATERIA.length], ordem: materias.length })
      setMaterias((lista) => [...lista, nova])
    } catch {
      avisar('Não consegui criar a matéria', 'erro')
    }
  }

  async function confirmarExclusao() {
    const alvo = apagando
    setApagando(null)
    const antes = materias
    setMaterias((lista) => lista.filter((m) => m.id !== alvo.id))
    try {
      await excluirMateria(alvo.id)
      if (pomo.materia_id === alvo.id) pomo.escolherMateria(null)
      
      avisar('Matéria excluída', 'info')
    } catch {
      setMaterias(antes) // deu erro: volta como estava
      avisar('Não consegui excluir', 'erro')
    }
  }

  async function adicionarTarefa(e, materiaId) {
    e.preventDefault()
    const texto = titulo.trim()
    if (!texto) return
    setTitulo('')
    try {
      const nova = await criarTarefa({ titulo: texto, status: 'a_fazer', materia_id: materiaId, ordem: Date.now() / 1000 })
      setTarefas((l) => [...l, nova])
      setAnotando(null)
      avisar('Tarefa criada', 'sucesso')
    } catch {
      setTitulo(texto)
      avisar('Não consegui criar a tarefa', 'erro')
    }
  }

  const abertas = (id) => tarefas.filter((t) => t.materia_id === id && t.status !== 'feito').length

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Matérias</h1>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setEditando({})}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-medium text-on-primary"
        >
          <Plus size={17} /> Nova matéria
        </motion.button>
      </div>

      {materias === null ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : materias.length === 0 ? (
        <div className="sombra mt-8 rounded-3xl border border-line bg-card px-6 py-10 text-center">
          <p className="text-4xl">📚</p>
          <p className="mt-3 font-medium">Nenhuma matéria ainda</p>
          <p className="mt-1 text-sm text-muted">Crie uma do zero ou comece com uma destas:</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {SUGESTOES.map((s, i) => (
              <motion.button
                key={s.nome}
                whileTap={{ scale: 0.95 }}
                onClick={() => criarSugestao(s, i)}
                className="rounded-full border border-line bg-bg px-3.5 py-1.5 text-sm hover:border-primary"
              >
                {s.emoji} {s.nome}
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <motion.div layout className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false}>
            {materias.map((m, i) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { delay: Math.min(i, 8) * 0.04 } }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ y: -3 }}
                onClick={() => navegar(`/notas?materia=${m.id}`)}
                className="sombra group relative cursor-pointer overflow-hidden rounded-2xl border border-line bg-card p-5 transition-colors hover:border-primary/40 max-sm:p-4"
              >
                <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: m.cor }} />
                {/* No celular (abaixo de sm) o card fica mais baixo: ícone | nome e contagem | botões,
                    tudo numa linha só (grade de 3 colunas). Do sm para cima, o layout continua o de antes. */}
                <div className="max-sm:grid max-sm:grid-cols-[auto_1fr_auto] max-sm:items-center max-sm:gap-x-3">
                <div className="flex items-start justify-between max-sm:contents">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl max-sm:row-span-2"
                    style={{ backgroundColor: m.cor + '55' }}
                  >
                    {m.emoji}
                  </div>
                  <div className="flex gap-1 opacity-100 transition-opacity max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1 md:opacity-0 md:group-hover:opacity-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation() // não abrir a matéria ao clicar no lápis
                        setEditando(m)
                      }}
                      className="rounded-lg p-1.5 text-muted hover:bg-line/60 hover:text-fg max-md:p-3"
                      title="Editar"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setApagando(m)
                      }}
                      className="rounded-lg p-1.5 text-muted hover:bg-line/60 hover:text-danger max-md:p-3"
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <h2 className="mt-3 font-medium max-sm:col-start-2 max-sm:row-start-1 max-sm:mt-0 max-sm:min-w-0 max-sm:truncate">{m.nome}</h2>
                <p className="text-sm tabular-nums text-muted max-sm:col-start-2 max-sm:row-start-2 max-sm:min-w-0">
                  {contagem[m.id] || 0} {contagem[m.id] === 1 ? 'nota' : 'notas'} · {abertas(m.id)}{' '}
                  {abertas(m.id) === 1 ? 'tarefa aberta' : 'tarefas abertas'}
                </p>
                </div>

                {/* Ações rápidas: o stopPropagation impede que o clique abra as notas */}
                <div className="mt-4 border-t border-line pt-3 max-sm:mt-3" onClick={(e) => e.stopPropagation()}>
                  {anotando === m.id ? (
                    <form onSubmit={(e) => adicionarTarefa(e, m.id)}>
                      <input
                        autoFocus
                        value={titulo}
                        onChange={(e) => setTitulo(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setAnotando(null)}
                        placeholder="Título e Enter (Esc fecha)"
                        aria-label={'Nova tarefa de ' + m.nome}
                        className="w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                      />
                    </form>
                  ) : (
                    <div className="flex items-center gap-4 text-sm font-medium">
                      <button
                        onClick={() => {
                          setTitulo('')
                          setAnotando(m.id)
                        }}
                        className="py-1.5 text-primary"
                      >
                        + Tarefa
                      </button>
                      {abertas(m.id) > 0 && (
                        <button onClick={() => navegar('/tarefas')} className="py-1.5 text-muted hover:text-fg">
                          Ver quadro →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <ModalMateria
        aberto={editando !== null}
        materia={editando?.id ? editando : null}
        onSalvar={salvar}
        onFechar={() => setEditando(null)}
      />
      <Confirmar
        aberto={apagando !== null}
        titulo={`Excluir "${apagando?.nome}"?`}
        texto="As notas dessa matéria NÃO são apagadas, só ficam sem matéria."
        botao="Excluir"
        perigo
        onConfirmar={confirmarExclusao}
        onFechar={() => setApagando(null)}
      />
    </div>
  )
}

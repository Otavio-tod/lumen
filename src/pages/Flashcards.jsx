import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Plus, Layers, RotateCcw, Pencil } from 'lucide-react'
import { listarFlashcards, listarMaterias, criarFlashcard, atualizarFlashcard, excluirFlashcard } from '../lib/dados'
import { proximaRevisao, textoIntervalo } from '../lib/estudo'
import { hojeISO } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { ModalFlashcard } from '../components/ModalFlashcard'
import { Skeleton } from '../components/Skeleton'
import { ChipsMateria } from '../components/ChipsMateria'
import { useGuardado } from '../lib/guardado'

const RESPOSTAS = [
  ['errei', 'Errei', 'bg-danger/12 text-danger'],
  ['dificil', 'Difícil', 'bg-warning/12 text-warning'],
  ['facil', 'Fácil', 'bg-success/12 text-success'],
]

export default function Flashcards() {
  const avisar = useToast()
  const [cards, setCards] = useGuardado('cards', null)
  const [materias, setMaterias] = useGuardado('materias', [])
  const [editando, setEditando] = useState(null)
  const [revisando, setRevisando] = useState(false)
  const [fila, setFila] = useState([])
  const [virado, setVirado] = useState(false)
  const [feitos, setFeitos] = useState(0)
  const [filtro, setFiltro] = useState(null) // id da matéria (null = todas)
  const hoje = hojeISO()

  useEffect(() => {
    Promise.all([listarFlashcards(), listarMaterias()])
      .then(([c, m]) => {
        setCards(c)
        setMaterias(m)
      })
      .catch(() => {
        setCards((v) => v ?? [])
        avisar('Não consegui carregar os cartões', 'erro')
      })
  }, [avisar])

  const visiveis = useMemo(() => cards?.filter((c) => !filtro || c.materia_id === filtro) || [], [cards, filtro])
  const paraHoje = useMemo(() => visiveis.filter((c) => c.proxima_revisao <= hoje), [visiveis, hoje])
  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias])

  function comecar() {
    setFila([...paraHoje].sort(() => Math.random() - 0.5))
    setFeitos(0)
    setVirado(false)
    setRevisando(true)
  }

  async function responder(resp) {
    const atual = fila[0]
    const mudancas = proximaRevisao(atual, resp)
    setCards((l) => l.map((c) => (c.id === atual.id ? { ...c, ...mudancas } : c)))
    // "Errei" volta pro fim da fila da sessão; as outras saem dela
    setFila((f) => (resp === 'errei' ? [...f.slice(1), { ...atual, ...mudancas }] : f.slice(1)))
    if (resp !== 'errei') setFeitos((n) => n + 1)
    setVirado(false)
    atualizarFlashcard(atual.id, mudancas).catch(() => avisar('Não consegui salvar a resposta', 'erro'))
  }

  async function salvar(dados) {
    const alvo = editando
    setEditando(null)
    try {
      if (alvo.id) {
        setCards((l) => l.map((c) => (c.id === alvo.id ? { ...c, ...dados } : c)))
        await atualizarFlashcard(alvo.id, dados)
      } else {
        const novo = await criarFlashcard(dados)
        setCards((l) => [novo, ...l])
        avisar('Cartão criado', 'sucesso')
      }
    } catch {
      avisar('Não consegui salvar o cartão', 'erro')
    }
  }

  async function excluir(c) {
    setEditando(null)
    setCards((l) => l.filter((x) => x.id !== c.id))
    excluirFlashcard(c.id).catch(() => avisar('Não consegui excluir', 'erro'))
  }

  // Atalhos na revisão: espaço vira o cartão; 1, 2 e 3 respondem
  useEffect(() => {
    if (!revisando || !fila[0]) return
    function tecla(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space' && !virado) {
        e.preventDefault()
        setVirado(true)
      } else if (virado && RESPOSTAS[Number(e.key) - 1]) responder(RESPOSTAS[Number(e.key) - 1][0])
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  // ---------- Modo revisão ----------
  if (revisando) {
    const atual = fila[0]
    return (
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between">
          <button onClick={() => setRevisando(false)} className="text-sm font-medium text-primary">
            ← Sair da revisão
          </button>
          <span className="text-sm tabular-nums text-muted">{atual ? `${fila.length} restantes` : ''}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ scaleX: feitos / (feitos + fila.length || 1) }}
          />
        </div>
        {!atual ? (
          <div className="sombra mt-8 rounded-3xl border border-line bg-card px-6 py-14 text-center">
            <p className="text-5xl">🎉</p>
            <p className="mt-3 text-lg font-semibold">Revisão concluída!</p>
            <p className="mt-1 text-sm text-muted">
              {feitos} {feitos === 1 ? 'cartão revisado' : 'cartões revisados'}
            </p>
            <button
              onClick={() => setRevisando(false)}
              className="mt-6 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-on-primary"
            >
              Voltar
            </button>
          </div>
        ) : (
          <>
            <motion.button
              key={atual.id + (virado ? 'v' : 'f')}
              initial={{ opacity: 0, rotateY: virado ? -70 : 0, scale: virado ? 1 : 0.97 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              transition={{ duration: 0.25 }}
              onClick={() => setVirado(true)}
              className="sombra mt-6 flex min-h-64 w-full flex-col items-center justify-center rounded-3xl border border-line bg-card p-8 text-center"
            >
              <span className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
                {virado ? 'Resposta' : 'Pergunta'}
              </span>
              <span className="whitespace-pre-wrap text-xl font-medium">{virado ? atual.verso : atual.frente}</span>
              {!virado && <span className="mt-6 text-xs text-muted">Toque ou aperte espaço</span>}
            </motion.button>
            <div className="mt-5 grid h-16 grid-cols-3 gap-3">
              {virado &&
                RESPOSTAS.map(([v, nome, cor]) => (
                  <motion.button
                    key={v}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => responder(v)}
                    className={`rounded-2xl text-sm font-semibold ${cor}`}
                  >
                    {nome}
                    <span className="block text-[11px] font-normal opacity-75">
                      {textoIntervalo(proximaRevisao(atual, v).intervalo_dias)}
                    </span>
                  </motion.button>
                ))}
            </div>
          </>
        )}
      </div>
    )
  }

  // ---------- Lista ----------
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Flashcards</h1>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setEditando({ materia_id: filtro })}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-medium text-on-primary"
        >
          <Plus size={17} /> Novo cartão
        </motion.button>
      </div>

      {materias.length > 0 && (
        <ChipsMateria materias={materias} valor={filtro} onMudar={setFiltro} rotuloVazio="Todas" className="mt-4" />
      )}

      {cards === null ? (
        <Skeleton className="mt-6 h-32" />
      ) : (
        <>
          <div className="sombra mt-6 flex items-center gap-4 rounded-2xl border border-line bg-card p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <Layers size={22} />
            </div>
            <div className="flex-1">
              <p className="font-medium">
                {paraHoje.length === 0 ? 'Nada pra revisar hoje 🎉' : `${paraHoje.length} para revisar hoje`}
              </p>
              <p className="text-sm tabular-nums text-muted">
                {visiveis.length} {visiveis.length === 1 ? 'cartão' : 'cartões'}
              </p>
            </div>
            <button
              onClick={comecar}
              disabled={paraHoje.length === 0}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-40"
            >
              Revisar
            </button>
          </div>

          {visiveis.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line px-4 py-10 text-center">
              <p className="font-medium">Transforme dúvidas em cartões</p>
              <p className="mt-1 text-sm text-muted">
                Crie aqui, ou selecione um texto dentro de uma nota e clique em “Criar flashcard”.
              </p>
              <button
                onClick={() => setEditando({ materia_id: filtro })}
                className="mt-4 rounded-xl bg-primary/12 px-4 py-2 text-sm font-medium text-primary"
              >
                Criar cartão
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {visiveis.map((c) => (
                <div key={c.id} className="sombra group rounded-2xl border border-line bg-card p-4">
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-sm font-medium">{c.frente}</p>
                    <button
                      onClick={() => setEditando(c)}
                      className="rounded-lg p-1 text-muted hover:bg-line/60 hover:text-fg"
                      aria-label="Editar cartão"
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{c.verso}</p>
                  <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                    {materiaPorId[c.materia_id] && <span>{materiaPorId[c.materia_id].emoji}</span>}
                    <RotateCcw size={11} />
                    {c.proxima_revisao <= hoje
                      ? 'revisar hoje'
                      : `volta em ${textoIntervalo(Math.round((new Date(c.proxima_revisao) - new Date(hoje)) / 864e5))}`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <ModalFlashcard
        card={editando}
        materias={materias}
        onSalvar={salvar}
        onExcluir={excluir}
        onFechar={() => setEditando(null)}
      />
    </div>
  )
}

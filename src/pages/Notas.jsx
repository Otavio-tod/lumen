import { Suspense, lazy, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Search, Pin, Star, NotebookPen } from 'lucide-react'
import {
  listarNotas,
  listarMaterias,
  criarNota,
  atualizarNota,
  excluirNotaDeVez,
  limparLixeiraAntiga,
} from '../lib/dados'
import { tempoRelativo, diasRestantesLixeira } from '../lib/formato'
import { useToast } from '../context/ToastContext'
import { useBusca } from '../context/BuscaContext'
import { Confirmar } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { useGuardado } from '../lib/guardado'

// O editor é pesado: só baixa quando você abre uma nota (a lista aparece na hora)
const PainelNota = lazy(() => import('../components/PainelNota'))

const VISTAS = [
  ['todas', 'Todas'],
  ['favoritas', 'Favoritas'],
  ['lixeira', 'Lixeira'],
]

export default function Notas() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const materiaFiltro = params.get('materia') || ''
  const navegar = useNavigate()
  const location = useLocation()
  const avisar = useToast()
  const abrirBusca = useBusca()

  const [notas, setNotas] = useGuardado('notas', null) // null = carregando
  const [materias, setMaterias] = useGuardado('materias', [])
  const [vista, setVista] = useState('todas')
  const [filtroTexto, setFiltroTexto] = useState('')
  const [tagFiltro, setTagFiltro] = useState('')
  const [apagando, setApagando] = useState(null)
  const [confirmarAberto, setConfirmarAberto] = useState(false)
  const novas = useRef(new Set()) // notas criadas agora (não precisam ser buscadas no banco)
  const criandoPelaBusca = useRef(false)

  useEffect(() => {
    limparLixeiraAntiga().catch(() => {})
    Promise.all([listarNotas(), listarMaterias()])
      .then(([n, m]) => {
        setNotas(n)
        setMaterias(m)
      })
      .catch(() => {
        setNotas((v) => v ?? [])
        avisar('Não consegui carregar as notas', 'erro')
      })
  }, [avisar])

  // Abre uma nota mantendo o filtro de matéria na URL
  const irPara = useCallback(
    (notaId) => navegar({ pathname: notaId ? `/notas/${notaId}` : '/notas', search: location.search }),
    [navegar, location.search],
  )

  // Depois que a nota nova abriu uma vez, ela passa a ser buscada no banco como as outras
  const esquecerNova = useCallback((notaId) => novas.current.delete(notaId), [])

  // Atualiza só a tela (o editor já cuida de salvar no banco)
  const aoMudar = useCallback((notaId, parcial) => {
    setNotas((lista) => lista?.map((n) => (n.id === notaId ? { ...n, ...parcial } : n)))
  }, [])

  // Atualização otimista: muda na tela, salva no banco, e desfaz se der erro
  const mudar = useCallback(
    async (notaId, mudancas) => {
      let antes = null
      setNotas((lista) =>
        lista.map((n) => {
          if (n.id !== notaId) return n
          antes = n
          return { ...n, ...mudancas }
        }),
      )
      try {
        await atualizarNota(notaId, mudancas)
      } catch {
        setNotas((lista) => lista.map((n) => (n.id === notaId && antes ? antes : n)))
        avisar('Não consegui salvar essa mudança', 'erro')
      }
    },
    [avisar],
  )

  const criar = useCallback(async () => {
    const nova = {
      id: crypto.randomUUID(),
      titulo: '',
      texto: '',
      materia_id: materiaFiltro || null,
      tags: [],
      fixada: false,
      favorita: false,
      excluida_em: null,
      atualizado_em: new Date().toISOString(),
    }
    novas.current.add(nova.id)
    setNotas((lista) => [nova, ...(lista || [])])
    setVista('todas')
    setFiltroTexto('')
    setTagFiltro('')
    try {
      await criarNota({ id: nova.id, titulo: '', materia_id: nova.materia_id })
      irPara(nova.id)
    } catch {
      setNotas((lista) => lista.filter((n) => n.id !== nova.id))
      avisar('Não consegui criar a nota', 'erro')
    }
  }, [materiaFiltro, irPara, avisar])

  // "Nova nota" pedida pela busca Ctrl+K
  useEffect(() => {
    if (location.state?.criar && notas && !criandoPelaBusca.current) {
      criandoPelaBusca.current = true
      navegar(location.pathname + location.search, { replace: true, state: null })
      criar().finally(() => (criandoPelaBusca.current = false))
    }
  }, [location, notas, criar, navegar])

  function moverLixeira(nota) {
    mudar(nota.id, { excluida_em: new Date().toISOString(), fixada: false })
    if (id === nota.id) irPara(null)
    avisar('Nota movida pra lixeira', 'info', {
      rotulo: 'Desfazer',
      fn: () => mudar(nota.id, { excluida_em: null, fixada: nota.fixada }),
    })
  }

  async function excluirDeVez() {
    const alvo = apagando
    setConfirmarAberto(false)
    setNotas((lista) => lista.filter((n) => n.id !== alvo.id))
    if (id === alvo.id) irPara(null)
    try {
      await excluirNotaDeVez(alvo.id)
    } catch {
      avisar('Não consegui excluir', 'erro')
    }
  }

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias])

  const todasTags = useMemo(() => {
    const s = new Set()
    notas?.forEach((n) => !n.excluida_em && n.tags?.forEach((t) => s.add(t)))
    return [...s].sort()
  }, [notas])

  const visiveis = useMemo(() => {
    if (!notas) return []
    const t = filtroTexto.trim().toLowerCase()
    return notas
      .filter((n) => {
        if (vista === 'lixeira') {
          if (!n.excluida_em || diasRestantesLixeira(n.excluida_em) === 0) return false
        } else {
          if (n.excluida_em) return false
          if (vista === 'favoritas' && !n.favorita) return false
        }
        if (materiaFiltro && n.materia_id !== materiaFiltro) return false
        if (tagFiltro && !n.tags?.includes(tagFiltro)) return false
        if (t && !`${n.titulo}\n${n.texto}`.toLowerCase().includes(t)) return false
        return true
      })
      .sort((a, b) => Number(b.fixada) - Number(a.fixada)) // fixadas primeiro
  }, [notas, vista, materiaFiltro, tagFiltro, filtroTexto])

  const aberta = notas?.find((n) => n.id === id)

  return (
    <div className="md:grid md:grid-cols-[290px_minmax(0,1fr)] md:gap-8">
      {/* ---------- LISTA ---------- */}
      <aside
        className={`${id ? 'hidden md:block' : ''} md:sticky md:top-8 md:max-h-[calc(100dvh-4rem)] md:overflow-y-auto md:pb-4 md:pr-1`}
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Notas</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={abrirBusca}
              className="rounded-xl p-2 text-muted hover:bg-line/60 hover:text-fg"
              title="Buscar (Ctrl+K)"
            >
              <Search size={19} />
            </button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={criar}
              className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-on-primary"
            >
              <Plus size={17} /> Nova
            </motion.button>
          </div>
        </div>

        <input
          value={filtroTexto}
          onChange={(e) => setFiltroTexto(e.target.value)}
          placeholder="Filtrar notas…"
          className="mt-4 w-full rounded-xl border border-line bg-card px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
        />

        <div className="mt-3 flex rounded-xl bg-line/60 p-1">
          {VISTAS.map(([valor, texto]) => (
            <button
              key={valor}
              onClick={() => setVista(valor)}
              className="relative flex-1 rounded-lg py-1 text-xs font-medium"
            >
              {vista === valor && (
                <motion.span
                  layoutId="vista-notas"
                  className="sombra absolute inset-0 rounded-lg bg-card"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative">{texto}</span>
            </button>
          ))}
        </div>

        {materias.length > 0 && (
          <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
            <Chip ativo={!materiaFiltro} onClick={() => setParams({})}>
              Todas as matérias
            </Chip>
            {materias.map((m) => (
              <Chip key={m.id} ativo={materiaFiltro === m.id} onClick={() => setParams({ materia: m.id })}>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: m.cor }} />
                {m.emoji} {m.nome}
              </Chip>
            ))}
          </div>
        )}

        {todasTags.length > 0 && (
          <div className="-mx-1 mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {todasTags.map((t) => (
              <Chip key={t} ativo={tagFiltro === t} onClick={() => setTagFiltro(tagFiltro === t ? '' : t)} tag>
                #{t}
              </Chip>
            ))}
          </div>
        )}

        <div className="mt-3 space-y-1">
          {notas === null ? (
            [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[74px]" />)
          ) : visiveis.length === 0 ? (
            <ListaVazia vista={vista} filtrando={Boolean(filtroTexto || tagFiltro || materiaFiltro)} onCriar={criar} />
          ) : (
            <AnimatePresence initial={false}>
              {visiveis.map((n) => (
                <ItemNota
                  key={n.id}
                  nota={n}
                  materia={materiaPorId[n.materia_id]}
                  ativo={n.id === id}
                  onAbrir={irPara}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      </aside>

      {/* ---------- EDITOR ---------- */}
      <section className={id ? '' : 'hidden md:block'}>
        {id && aberta ? (
          <Suspense fallback={<EsqueletoEditor />}>
            <PainelNota
              key={id}
              item={aberta}
              nova={novas.current.has(id)}
              onAbriuNova={esquecerNova}
              materias={materias}
              onMudou={aoMudar}
              onVoltar={() => irPara(null)}
              onFixar={(n) => mudar(n.id, { fixada: !n.fixada })}
              onFavoritar={(n) => mudar(n.id, { favorita: !n.favorita })}
              onLixeira={moverLixeira}
              onRestaurar={(n) => {
                mudar(n.id, { excluida_em: null })
                avisar('Nota restaurada', 'sucesso')
              }}
              onExcluirDeVez={(n) => {
                setApagando(n)
                setConfirmarAberto(true)
              }}
            />
          </Suspense>
        ) : id && notas === null ? (
          <EsqueletoEditor />
        ) : id ? (
          <p className="pt-10 text-center text-muted">Essa nota não existe mais.</p>
        ) : (
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <NotebookPen size={30} strokeWidth={1.6} />
            </span>
            <p className="mt-4 text-lg font-semibold">O que você aprendeu hoje?</p>
            <p className="mt-1 text-sm text-muted">Explicar com suas palavras ajuda a fixar.</p>
            <button onClick={criar} className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary">
              Escrever uma nota
            </button>
            {visiveis.length > 0 && vista !== 'lixeira' && (
              <div className="mt-8 w-full max-w-sm text-left">
                <p className="text-xs font-semibold text-muted">Continue de onde parou</p>
                {[...visiveis]
                  .sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em))
                  .slice(0, 3)
                  .map((n) => (
                    <button
                      key={n.id}
                      onClick={() => irPara(n.id)}
                      className="mt-2 flex w-full items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5 text-sm hover:border-primary"
                    >
                      <span className="min-w-0 flex-1 truncate text-left">{n.titulo || 'Sem título'}</span>
                      <span className="shrink-0 text-xs text-muted">{tempoRelativo(n.atualizado_em)}</span>
                    </button>
                  ))}
              </div>
            )}
            <p className="mt-6 text-xs text-muted">Dica: Ctrl+K busca em todas as notas</p>
          </div>
        )}
      </section>

      <Confirmar
        aberto={confirmarAberto}
        titulo="Excluir pra sempre?"
        texto="Essa nota não vai mais poder ser recuperada."
        botao="Excluir"
        perigo
        onConfirmar={excluirDeVez}
        onFechar={() => setConfirmarAberto(false)}
      />
    </div>
  )
}

function EsqueletoEditor() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-64" />
    </div>
  )
}

// memo = só redesenha o item que mudou (lista rápida mesmo com muitas notas)
const ItemNota = memo(function ItemNota({ nota, materia, ativo, onAbrir }) {
  const previa = nota.texto?.replace(/\s+/g, ' ').trim()
  return (
    <motion.button
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.18 }}
      onClick={() => onAbrir(nota.id)}
      className={`relative block w-full rounded-xl px-3 py-2.5 text-left ${ativo ? '' : 'hover:bg-line/40'}`}
    >
      {ativo && (
        <motion.span
          layoutId="nota-ativa"
          className="absolute inset-0 rounded-xl bg-primary/12"
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      )}
      <span className="relative flex items-center gap-1.5">
        {nota.fixada && <Pin size={13} className="shrink-0 text-primary" fill="currentColor" />}
        <span className={`truncate text-[15px] font-medium ${nota.titulo ? '' : 'text-muted'}`}>
          {nota.titulo || 'Sem título'}
        </span>
        {nota.favorita && <Star size={13} className="ml-auto shrink-0 text-warning" fill="currentColor" />}
      </span>
      <span className="relative mt-0.5 line-clamp-1 text-sm text-muted">{previa || 'Nota vazia'}</span>
      <span className="relative mt-1 flex items-center gap-2 text-xs text-muted">
        {materia && (
          <span className="flex min-w-0 items-center gap-1">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: materia.cor }} />
            <span className="truncate">{materia.nome}</span>
          </span>
        )}
        <span className="ml-auto shrink-0">
          {nota.excluida_em ? `apaga em ${diasRestantesLixeira(nota.excluida_em)}d` : tempoRelativo(nota.atualizado_em)}
        </span>
      </span>
    </motion.button>
  )
})

function Chip({ ativo, onClick, children, tag }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        ativo
          ? tag
            ? 'border-accent bg-accent/15 text-accent'
            : 'border-primary bg-primary/12 text-primary'
          : 'border-line bg-card text-fg/80 hover:border-muted/50'
      }`}
    >
      {children}
    </button>
  )
}

function ListaVazia({ vista, filtrando, onCriar }) {
  const texto =
    vista === 'lixeira'
      ? 'A lixeira está vazia'
      : vista === 'favoritas'
        ? 'Nenhuma favorita ainda. Use a ⭐ dentro de uma nota.'
        : filtrando
          ? 'Nenhuma nota com esse filtro'
          : 'Você ainda não tem notas'
  return (
    <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
      <p>{texto}</p>
      {vista === 'todas' && !filtrando && (
        <button onClick={onCriar} className="mt-3 font-medium text-primary">
          Criar a primeira nota
        </button>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, Plus, NotebookPen, CornerDownLeft } from 'lucide-react'
import { pesquisarNotas } from '../lib/dados'
import { trecho } from '../lib/formato'
import { PAGINAS } from '../lib/navegacao'

// Busca estilo Spotlight do Mac
export function BuscaRapida({ aberta, onFechar }) {
  return (
    <AnimatePresence>
      {aberta && (
        <div className="fixed inset-0 z-[55] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onFechar}
          />
          <motion.div
            role="dialog"
            aria-label="Busca"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
            className="sombra relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card"
          >
            <Conteudo onFechar={onFechar} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function Conteudo({ onFechar }) {
  const navegar = useNavigate()
  const [termo, setTermo] = useState('')
  const [notas, setNotas] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [selecionado, setSelecionado] = useState(0)
  const listaRef = useRef(null)

  // Espera 200ms depois de parar de digitar pra buscar no banco
  useEffect(() => {
    const t = termo.trim()
    if (!t) {
      setNotas([])
      return
    }
    setBuscando(true)
    let valido = true
    const timer = setTimeout(() => {
      pesquisarNotas(t)
        .then((r) => valido && setNotas(r))
        .catch(() => valido && setNotas([]))
        .finally(() => valido && setBuscando(false))
    }, 200)
    return () => {
      valido = false
      clearTimeout(timer)
    }
  }, [termo])

  // Junta tudo numa lista só: notas, ações e páginas
  const itens = useMemo(() => {
    const t = termo.trim().toLowerCase()
    const lista = notas.map((n) => ({
      chave: 'n' + n.id,
      Icone: NotebookPen,
      titulo: n.titulo || 'Sem título',
      sub: trecho(n.texto, t),
      ir: () => navegar(`/notas/${n.id}`),
    }))
    if (!t || 'nova nota'.includes(t)) {
      lista.push({
        chave: 'nova',
        Icone: Plus,
        titulo: 'Nova nota',
        ir: () => navegar('/notas', { state: { criar: true } }),
      })
    }
    PAGINAS.filter((p) => !t || p.label.toLowerCase().includes(t)).forEach((p) =>
      lista.push({
        chave: 'p' + p.to,
        Icone: p.icone,
        titulo: p.label,
        sub: 'Ir para a página',
        ir: () => navegar(p.to),
      }),
    )
    return lista
  }, [notas, termo, navegar])

  const sel = Math.min(selecionado, Math.max(0, itens.length - 1))

  function escolher(item) {
    onFechar()
    item.ir()
  }

  function teclas(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelecionado((sel + 1) % itens.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelecionado((sel - 1 + itens.length) % itens.length)
    } else if (e.key === 'Enter' && itens[sel]) {
      e.preventDefault()
      escolher(itens[sel])
    } else if (e.key === 'Escape') {
      onFechar()
    }
  }

  useEffect(() => {
    listaRef.current?.querySelector('[data-selecionado="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={19} className={buscando ? 'animate-pulse text-primary' : 'text-muted'} />
        <input
          autoFocus
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value)
            setSelecionado(0)
          }}
          onKeyDown={teclas}
          placeholder="Buscar notas, páginas…"
          className="w-full bg-transparent py-4 text-[17px] outline-none placeholder:text-muted"
        />
        <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted sm:block">Esc</kbd>
      </div>

      <div ref={listaRef} className="max-h-[50vh] overflow-y-auto p-2">
        {termo.trim() && !buscando && notas.length === 0 && (
          <p className="px-3 py-2 text-sm text-muted">Nenhuma nota com “{termo.trim()}”</p>
        )}
        {itens.map((item, i) => (
          <button
            key={item.chave}
            data-selecionado={i === sel}
            onMouseMove={() => setSelecionado(i)}
            onClick={() => escolher(item)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === sel ? 'bg-primary/12' : ''}`}
          >
            <item.Icone size={18} className={i === sel ? 'shrink-0 text-primary' : 'shrink-0 text-muted'} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{item.titulo}</span>
              {item.sub && <span className="block truncate text-xs text-muted">{item.sub}</span>}
            </span>
            {i === sel && <CornerDownLeft size={15} className="shrink-0 text-muted" />}
          </button>
        ))}
      </div>
    </>
  )
}

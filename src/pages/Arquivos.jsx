import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Upload, FileText, Image as Imagem, File, Trash2, X, Download, Loader2 } from 'lucide-react'
import {
  listarArquivos,
  listarMaterias,
  enviarArquivo,
  baixarArquivo,
  excluirArquivo,
  atualizarArquivo,
  LIMITE_ARQUIVO_MB,
} from '../lib/dados'
import { tempoRelativo } from '../lib/formato'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Confirmar } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { useGuardado } from '../lib/guardado'

const ehPdf = (a) => a.tipo === 'application/pdf' || a.nome.toLowerCase().endsWith('.pdf')
const ehImagem = (a) => a.tipo?.startsWith('image/')
const tamanho = (b) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`)

export default function Arquivos() {
  const { user } = useAuth()
  const avisar = useToast()
  const [arquivos, setArquivos] = useGuardado('arquivos', null)
  const [materias, setMaterias] = useGuardado('materias', [])
  const [filtro, setFiltro] = useState('')
  const [materiaEnvio, setMateriaEnvio] = useState('')
  const [enviando, setEnviando] = useState(0)
  const [arrastando, setArrastando] = useState(false)
  const [aberto, setAberto] = useState(null)
  const [apagando, setApagando] = useState(null)
  const entrada = useRef(null)

  useEffect(() => {
    Promise.all([listarArquivos(), listarMaterias()])
      .then(([a, m]) => {
        setArquivos(a)
        setMaterias(m)
      })
      .catch(() => {
        setArquivos((v) => v ?? [])
        avisar('Não consegui carregar os arquivos', 'erro')
      })
  }, [avisar])

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias])
  const visiveis = useMemo(() => (arquivos || []).filter((a) => !filtro || a.materia_id === filtro), [arquivos, filtro])

  async function enviar(lista) {
    for (const arq of lista) {
      const okTipo = arq.type === 'application/pdf' || arq.type.startsWith('image/') || /\.pdf$/i.test(arq.name)
      // SVG é uma imagem que pode carregar código dentro: não aceita
      if (!okTipo || arq.type === 'image/svg+xml' || /\.svg$/i.test(arq.name)) {
        avisar(`"${arq.name}" não é PDF nem imagem`, 'erro')
        continue
      }
      if (arq.size > LIMITE_ARQUIVO_MB * 1048576) {
        avisar(`"${arq.name}" passa de ${LIMITE_ARQUIVO_MB} MB`, 'erro')
        continue
      }
      setEnviando((n) => n + 1)
      try {
        const novo = await enviarArquivo(arq, user.id, materiaEnvio || null)
        setArquivos((l) => [novo, ...l])
        avisar(`${arq.name} enviado`, 'sucesso')
      } catch {
        avisar(`Não consegui enviar "${arq.name}"`, 'erro')
      }
      setEnviando((n) => n - 1)
    }
  }

  // Filtrar por matéria também já escolhe a matéria do próximo envio
  function filtrar(id) {
    setFiltro(id)
    setMateriaEnvio(id)
  }

  async function excluir() {
    const alvo = apagando
    setApagando(null)
    const antes = arquivos
    setArquivos((l) => l.filter((a) => a.id !== alvo.id))
    try {
      await excluirArquivo(alvo)
    } catch {
      setArquivos(antes)
      avisar('Não consegui excluir', 'erro')
    }
  }

  function mudarMateria(arq, materia_id) {
    const antes = arquivos
    setArquivos((l) => l.map((a) => (a.id === arq.id ? { ...a, materia_id } : a)))
    atualizarArquivo(arq.id, { materia_id }).catch(() => {
      setArquivos(antes)
      avisar('Não consegui mudar a matéria', 'erro')
    })
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Arquivos</h1>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          enviar([...e.dataTransfer.files])
        }}
        className={`mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed px-4 py-8 text-center transition-colors ${arrastando ? 'border-primary bg-primary/8' : 'border-line'}`}
      >
        <Upload size={28} className="text-primary" />
        <p className="mt-2 font-medium">Arraste PDFs e imagens aqui</p>
        <p className="text-sm text-muted">ou escolha no computador (até {LIMITE_ARQUIVO_MB} MB cada)</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <select
            value={materiaEnvio}
            onChange={(e) => setMateriaEnvio(e.target.value)}
            className="rounded-xl border border-line bg-card px-3 py-2 text-sm"
            aria-label="Matéria do arquivo"
          >
            <option value="">Sem matéria</option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.emoji} {m.nome}
              </option>
            ))}
          </select>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => entrada.current.click()}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary"
          >
            {enviando > 0 ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {enviando > 0 ? 'Enviando…' : 'Escolher arquivos'}
          </motion.button>
          <input
            ref={entrada}
            type="file"
            multiple
            accept="application/pdf,image/*"
            className="hidden"
            onChange={(e) => {
              enviar([...e.target.files])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      {materias.length > 0 && (
        <div className="-mx-1 mt-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <Chip ativo={!filtro} onClick={() => filtrar('')}>
            Todos
          </Chip>
          {materias.map((m) => (
            <Chip key={m.id} ativo={filtro === m.id} onClick={() => filtrar(m.id)}>
              {m.emoji} {m.nome}
              <span className="ml-1.5 tabular-nums opacity-70">
                {(arquivos || []).filter((a) => a.materia_id === m.id).length}
              </span>
            </Chip>
          ))}
        </div>
      )}

      {arquivos === null ? (
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : visiveis.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
          <p>{filtro ? 'Nenhum arquivo nesta matéria' : 'Guarde aqui os PDFs e prints das aulas'}</p>
          <button onClick={() => entrada.current.click()} className="mt-3 font-medium text-primary">
            Enviar o primeiro →
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {visiveis.map((a) => {
              const Icone = ehPdf(a) ? FileText : ehImagem(a) ? Imagem : File
              return (
                <motion.div
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="sombra flex items-center gap-3 rounded-2xl border border-line bg-card p-3"
                >
                  <button onClick={() => setAberto(a)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ehPdf(a) ? 'bg-danger/12 text-danger' : 'bg-primary/12 text-primary'}`}
                    >
                      <Icone size={21} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{a.nome}</span>
                      <span className="block text-xs tabular-nums text-muted">
                        {tamanho(a.tamanho)} · {tempoRelativo(a.criado_em)}
                      </span>
                    </span>
                  </button>
                  <select
                    value={a.materia_id || ''}
                    onChange={(e) => mudarMateria(a, e.target.value || null)}
                    className="hidden max-w-36 rounded-lg border border-line bg-bg px-2 py-1 text-xs sm:block"
                    aria-label={'Matéria de ' + a.nome}
                  >
                    <option value="">Sem matéria</option>
                    {materias.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.emoji} {m.nome}
                      </option>
                    ))}
                  </select>
                  {materiaPorId[a.materia_id] && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full sm:hidden"
                      style={{ backgroundColor: materiaPorId[a.materia_id].cor }}
                    />
                  )}
                  <button
                    onClick={() => setApagando(a)}
                    className="rounded-lg p-2 text-muted hover:bg-line/60 hover:text-danger"
                    aria-label={'Excluir ' + a.nome}
                  >
                    <Trash2 size={17} />
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      <Visualizador arquivo={aberto} onFechar={() => setAberto(null)} />
      <Confirmar
        aberto={apagando !== null}
        titulo={`Excluir "${apagando?.nome}"?`}
        texto="O arquivo vai ser apagado de vez."
        botao="Excluir"
        perigo
        onConfirmar={excluir}
        onFechar={() => setApagando(null)}
      />
    </div>
  )
}

function Chip({ ativo, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${ativo ? 'border-primary bg-primary/12 text-primary' : 'border-line bg-card text-fg/80'}`}
    >
      {children}
    </button>
  )
}

// Baixa o arquivo como Blob e mostra aqui dentro (assim funciona mesmo com as travas de segurança do Storage)
function Visualizador({ arquivo, onFechar }) {
  const [url, setUrl] = useState(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    if (!arquivo) return
    let ativo = true
    let criada = null
    setUrl(null)
    setErro(false)
    baixarArquivo(arquivo.caminho)
      .then((blob) => {
        if (!ativo) return
        const tipo = ehPdf(arquivo) ? 'application/pdf' : blob.type
        criada = URL.createObjectURL(new Blob([blob], { type: tipo }))
        setUrl(criada)
      })
      .catch(() => ativo && setErro(true))
    const esc = (e) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', esc)
    return () => {
      ativo = false
      window.removeEventListener('keydown', esc)
      if (criada) URL.revokeObjectURL(criada)
    }
  }, [arquivo, onFechar])

  return (
    <AnimatePresence>
      {arquivo && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-bg"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-label={arquivo.nome}
        >
          <div className="vidro flex items-center gap-2 border-b border-line px-4 py-3">
            <p className="min-w-0 flex-1 truncate font-medium">{arquivo.nome}</p>
            {url && (
              <a
                href={url}
                download={arquivo.nome}
                className="rounded-lg p-2 text-muted hover:bg-line/60 hover:text-fg"
                aria-label="Baixar"
              >
                <Download size={19} />
              </a>
            )}
            <button
              onClick={onFechar}
              className="rounded-lg p-2 text-muted hover:bg-line/60 hover:text-fg"
              aria-label="Fechar"
            >
              <X size={20} />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            {erro ? (
              <p className="p-10 text-center text-danger">Não consegui abrir o arquivo. Confira sua internet.</p>
            ) : !url ? (
              <div className="flex h-full items-center justify-center text-muted">
                <Loader2 className="animate-spin" />
              </div>
            ) : ehImagem(arquivo) ? (
              <div className="flex h-full items-center justify-center overflow-auto p-4">
                <img src={url} alt={arquivo.nome} className="max-h-full max-w-full rounded-xl object-contain" />
              </div>
            ) : (
              <iframe src={url} title={arquivo.nome} className="h-full w-full border-0" />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

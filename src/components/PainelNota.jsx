import { useCallback, useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  Pin,
  Star,
  Trash2,
  RotateCcw,
  Check,
  Loader2,
  AlertCircle,
  X,
  Download,
  FileText,
  FileDown,
} from 'lucide-react'
import { extensoes } from './editor/extensoes'
import { BarraFerramentas } from './editor/BarraFerramentas'
import './editor/editor.css'
import { buscarNota, atualizarNota, criarFlashcard } from '../lib/dados'
import { ModalFlashcard } from './ModalFlashcard'
import { useToast } from '../context/ToastContext'
import { diasRestantesLixeira } from '../lib/formato'
import { Skeleton } from './Skeleton'
import { jsonParaMarkdown, baixarTexto, imprimirNota, nomeArquivo } from '../lib/exportar'

const ESPERA_SALVAR = 800 // ms sem digitar até salvar

export default function PainelNota({
  item,
  nova: novaAgora,
  materias,
  onMudou,
  onVoltar,
  onFixar,
  onFavoritar,
  onLixeira,
  onRestaurar,
  onExcluirDeVez,
  onAbriuNova,
}) {
  const naLixeira = Boolean(item.excluida_em)
  const avisar = useToast()
  const [card, setCard] = useState(null)
  // "nova" só vale na hora que a nota abre (depois disso ela já tem conteúdo no banco)
  const [nova] = useState(novaAgora)
  useEffect(() => {
    if (nova) onAbriuNova?.(item.id)
  }, [nova, item.id, onAbriuNova])
  // undefined = carregando | null = nota vazia | objeto = conteúdo salvo
  const [conteudo, setConteudo] = useState(nova ? null : undefined)
  const [erroCarregar, setErroCarregar] = useState(false)
  const [titulo, setTitulo] = useState(item.titulo)
  const [tags, setTags] = useState(item.tags || [])
  const [status, setStatus] = useState('salvo') // 'salvando' | 'salvo' | 'erro'

  const editorRef = useRef(null)
  const pendente = useRef({}) // mudanças que ainda não foram pro banco
  const timer = useRef(null)
  const salvarRef = useRef(null)

  // Carrega o conteúdo completo da nota
  useEffect(() => {
    if (nova) return
    let ativo = true
    buscarNota(item.id)
      .then((n) => ativo && setConteudo(n?.conteudo ?? null))
      .catch(() => ativo && setErroCarregar(true))
    return () => {
      ativo = false
    }
  }, [item.id, nova])

  // Manda pro banco tudo que está pendente
  salvarRef.current = async () => {
    clearTimeout(timer.current)
    const dados = { ...pendente.current }
    pendente.current = {}
    if (dados.conteudoMudou) {
      delete dados.conteudoMudou
      const ed = editorRef.current
      if (ed && !ed.isDestroyed) {
        dados.conteudo = ed.getJSON()
        dados.texto = ed.getText({ blockSeparator: '\n' }).slice(0, 20000)
      }
    }
    if (Object.keys(dados).length === 0) return
    try {
      await atualizarNota(item.id, dados)
      if (dados.texto !== undefined) onMudou(item.id, { texto: dados.texto })
      if (Object.keys(pendente.current).length === 0) setStatus('salvo')
    } catch {
      // Deu erro (ex: internet caiu): guarda de volta e tenta de novo em 4s
      pendente.current = { ...dados, ...pendente.current }
      setStatus('erro')
      timer.current = setTimeout(() => salvarRef.current(), 4000)
    }
  }

  // Junta a mudança e espera você parar de digitar pra salvar (debounce)
  const agendar = useCallback((mudancas) => {
    pendente.current = { ...pendente.current, ...mudancas }
    setStatus('salvando')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => salvarRef.current(), ESPERA_SALVAR)
  }, [])

  // Salva na hora se fechar a aba, trocar de app no celular ou sair da nota
  useEffect(() => {
    const salvarJa = () => salvarRef.current()
    const aoEsconder = () => document.visibilityState === 'hidden' && salvarJa()
    window.addEventListener('beforeunload', salvarJa)
    document.addEventListener('visibilitychange', aoEsconder)
    return () => {
      window.removeEventListener('beforeunload', salvarJa)
      document.removeEventListener('visibilitychange', aoEsconder)
      salvarJa()
    }
  }, [])

  const aoEditar = useCallback(() => agendar({ conteudoMudou: true }), [agendar])
  const aoFicarPronto = useCallback((ed) => (editorRef.current = ed), [])

  function mudarTitulo(valor) {
    setTitulo(valor)
    onMudou(item.id, { titulo: valor })
    agendar({ titulo: valor })
  }

  function mudarTags(novas) {
    setTags(novas)
    onMudou(item.id, { tags: novas })
    agendar({ tags: novas })
  }

  function mudarMateria(valor) {
    const materia_id = valor || null
    onMudou(item.id, { materia_id })
    agendar({ materia_id })
  }

  return (
    <div>
      {/* Cabeçalho: matéria, status, botões */}
      <div className="flex items-center gap-2">
        <button onClick={onVoltar} className="-ml-1 rounded-lg p-1.5 text-primary md:hidden" aria-label="Voltar">
          <ArrowLeft size={20} />
        </button>
        <select
          value={item.materia_id || ''}
          onChange={(e) => mudarMateria(e.target.value)}
          disabled={naLixeira}
          className="max-w-[45%] truncate rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm"
          aria-label="Matéria"
        >
          <option value="">Sem matéria</option>
          {materias.map((m) => (
            <option key={m.id} value={m.id}>
              {m.emoji} {m.nome}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-1">
          {!naLixeira && <StatusSalvo status={status} />}
          {!naLixeira && (
            <>
              <BotaoIcone
                ativo={item.fixada}
                onClick={() => onFixar(item)}
                titulo={item.fixada ? 'Desafixar' : 'Fixar no topo'}
              >
                <Pin size={17} fill={item.fixada ? 'currentColor' : 'none'} />
              </BotaoIcone>
              <BotaoIcone
                ativo={item.favorita}
                cor="text-warning"
                onClick={() => onFavoritar(item)}
                titulo={item.favorita ? 'Tirar dos favoritos' : 'Favoritar'}
              >
                <Star size={17} fill={item.favorita ? 'currentColor' : 'none'} />
              </BotaoIcone>
              <MenuExportar editorRef={editorRef} titulo={titulo} />
              <BotaoIcone onClick={() => onLixeira(item)} titulo="Mover pra lixeira" perigo>
                <Trash2 size={17} />
              </BotaoIcone>
            </>
          )}
        </div>
      </div>

      {naLixeira && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm">
          <span className="mr-auto">Na lixeira. Apaga sozinha em {diasRestantesLixeira(item.excluida_em)} dias.</span>
          <button
            onClick={() => onRestaurar(item)}
            className="flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 font-medium"
          >
            <RotateCcw size={15} /> Restaurar
          </button>
          <button
            onClick={() => onExcluirDeVez(item)}
            className="rounded-lg px-2.5 py-1 font-medium text-danger hover:bg-danger/10"
          >
            Excluir pra sempre
          </button>
        </div>
      )}

      {/* Título */}
      <input
        value={titulo}
        onChange={(e) => mudarTitulo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            const ed = editorRef.current
            if (ed) {
              ed.view.dom.focus() // foca na hora (sem esperar o próximo quadro)
              ed.commands.focus('start')
            }
          }
        }}
        placeholder="Sem título"
        autoFocus={nova}
        disabled={naLixeira}
        maxLength={200}
        className="mt-5 w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-muted/60"
      />

      <CampoTags tags={tags} onMudar={mudarTags} desligado={naLixeira} />

      <div className="mt-4">
        {erroCarregar ? (
          <p className="rounded-xl bg-danger/10 p-4 text-sm text-danger">
            Não consegui abrir essa nota. Confira sua internet e recarregue a página.
          </p>
        ) : conteudo === undefined ? (
          <div className="space-y-3 pt-2">
            <Skeleton className="h-9" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : (
          <AreaEditor
            onCriarCard={(texto) => setCard({ frente: texto, materia_id: item.materia_id })}
            conteudoInicial={conteudo}
            editavel={!naLixeira}
            onPronto={aoFicarPronto}
            onAtualizou={aoEditar}
          />
        )}
      </div>
      <ModalFlashcard
        card={card}
        materias={materias}
        onFechar={() => setCard(null)}
        onSalvar={async (d) => {
          setCard(null)
          try {
            await criarFlashcard({ ...d, nota_id: item.id })
            avisar('Flashcard criado 🧠', 'sucesso')
          } catch {
            avisar('Não consegui criar o flashcard', 'erro')
          }
        }}
      />
    </div>
  )
}

function AreaEditor({ onCriarCard, conteudoInicial, editavel, onPronto, onAtualizou }) {
  const editor = useEditor({
    extensions: extensoes,
    content: conteudoInicial ?? '',
    editable: editavel,
    immediatelyRender: true,
    onUpdate: () => onAtualizou(),
  })

  useEffect(() => {
    onPronto(editor)
  }, [editor, onPronto])

  if (!editor) return null
  return (
    <>
      {editavel && <BarraFerramentas editor={editor} onCriarCard={onCriarCard} />}
      <EditorContent editor={editor} className="editor-lumen mt-4" />
    </>
  )
}

// Menu "Exportar": baixa em Markdown ou abre a impressão (Salvar como PDF)
function MenuExportar({ editorRef, titulo }) {
  const [aberto, setAberto] = useState(false)
  const nome = titulo.trim() || 'Sem título'

  function exportar(tipo) {
    const ed = editorRef.current
    setAberto(false)
    if (!ed) return
    if (tipo === 'md') baixarTexto(nomeArquivo(nome) + '.md', jsonParaMarkdown(ed.getJSON(), nome))
    else imprimirNota(nome, ed.getHTML())
  }

  return (
    <div className="relative">
      <BotaoIcone onClick={() => setAberto(!aberto)} titulo="Exportar nota" ativo={aberto}>
        <Download size={17} />
      </BotaoIcone>
      <AnimatePresence>
        {aberto && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setAberto(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.12 }}
              className="vidro sombra absolute right-0 top-full z-30 mt-1 w-52 origin-top-right rounded-xl border border-line p-1"
            >
              <button
                onClick={() => exportar('md')}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-line/60"
              >
                <FileText size={16} /> Markdown (.md)
              </button>
              <button
                onClick={() => exportar('pdf')}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-line/60"
              >
                <FileDown size={16} /> PDF (imprimir)
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function StatusSalvo({ status }) {
  const visual = {
    salvando: { Icone: Loader2, texto: 'Salvando', classe: 'text-muted', girar: true },
    salvo: { Icone: Check, texto: 'Salvo', classe: 'text-success' },
    erro: { Icone: AlertCircle, texto: 'Sem conexão, tentando…', classe: 'text-danger' },
  }[status]
  const { Icone } = visual
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={status}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -3 }}
        transition={{ duration: 0.15 }}
        className={`mr-1 flex items-center gap-1 text-xs font-medium ${visual.classe}`}
        aria-live="polite"
      >
        <Icone size={14} className={visual.girar ? 'animate-spin' : ''} />
        <span className="hidden sm:inline">{visual.texto}</span>
      </motion.span>
    </AnimatePresence>
  )
}

function BotaoIcone({ children, ativo, cor = 'text-primary', perigo, onClick, titulo }) {
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      aria-pressed={ativo}
      className={`rounded-lg p-1.5 hover:bg-line/60 ${ativo ? cor : 'text-muted'} ${perigo ? 'hover:text-danger' : 'hover:text-fg'}`}
    >
      {children}
    </motion.button>
  )
}

function CampoTags({ tags, onMudar, desligado }) {
  const [texto, setTexto] = useState('')

  function adicionar() {
    const tag = texto.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-')
    setTexto('')
    if (tag && !tags.includes(tag) && tags.length < 10) onMudar([...tags, tag])
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <AnimatePresence initial={false}>
        {tags.map((t) => (
          <motion.span
            key={t}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-0.5 rounded-full bg-accent/15 py-0.5 pl-2.5 pr-1 text-xs font-medium text-accent"
          >
            #{t}
            {!desligado && (
              <button
                onClick={() => onMudar(tags.filter((x) => x !== t))}
                className="rounded-full p-0.5 hover:bg-accent/20"
                aria-label={'Remover ' + t}
              >
                <X size={12} />
              </button>
            )}
          </motion.span>
        ))}
      </AnimatePresence>
      {!desligado && (
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              adicionar()
            } else if (e.key === 'Backspace' && !texto && tags.length) {
              onMudar(tags.slice(0, -1))
            }
          }}
          onBlur={adicionar}
          placeholder={tags.length ? '+ tag' : '+ adicionar tag (Enter)'}
          className="min-w-24 flex-1 bg-transparent py-0.5 text-xs outline-none placeholder:text-muted"
        />
      )}
    </div>
  )
}

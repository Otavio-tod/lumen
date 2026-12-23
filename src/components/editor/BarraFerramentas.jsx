import { useEditorState } from '@tiptap/react'
import {
  Heading1,
  Heading2,
  Bold,
  Italic,
  Strikethrough,
  Highlighter,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code,
  SquareCode,
  Table,
  Undo2,
  Redo2,
  Rows3,
  Columns3,
  Trash2,
  Layers,
} from 'lucide-react'
import { LINGUAGENS } from './extensoes'

// Barra de botões acima do texto. useEditorState = só redesenha quando algo muda
export function BarraFerramentas({ editor, onCriarCard }) {
  const e = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      h1: ed.isActive('heading', { level: 1 }),
      h2: ed.isActive('heading', { level: 2 }),
      negrito: ed.isActive('bold'),
      italico: ed.isActive('italic'),
      riscado: ed.isActive('strike'),
      destaque: ed.isActive('highlight'),
      lista: ed.isActive('bulletList'),
      numerada: ed.isActive('orderedList'),
      checklist: ed.isActive('taskList'),
      citacao: ed.isActive('blockquote'),
      codigoLinha: ed.isActive('code'),
      blocoCodigo: ed.isActive('codeBlock'),
      linguagem: ed.getAttributes('codeBlock').language || 'c',
      tabela: ed.isActive('table'),
      podeDesfazer: ed.can().undo(),
      podeRefazer: ed.can().redo(),
    }),
  })

  const c = () => editor.chain().focus()

  return (
    <div className="vidro sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-0.5 rounded-xl border border-line px-1 py-1 max-md:flex-nowrap max-md:overflow-x-auto max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden">
      <Botao
        ativo={e.h1}
        onClick={() => c().toggleHeading({ level: 1 }).run()}
        titulo="Título grande"
        Icone={Heading1}
      />
      <Botao ativo={e.h2} onClick={() => c().toggleHeading({ level: 2 }).run()} titulo="Subtítulo" Icone={Heading2} />
      <Separador />
      <Botao ativo={e.negrito} onClick={() => c().toggleBold().run()} titulo="Negrito (Ctrl+B)" Icone={Bold} />
      <Botao ativo={e.italico} onClick={() => c().toggleItalic().run()} titulo="Itálico (Ctrl+I)" Icone={Italic} />
      <Botao ativo={e.riscado} onClick={() => c().toggleStrike().run()} titulo="Riscado" Icone={Strikethrough} />
      <Botao ativo={e.destaque} onClick={() => c().toggleHighlight().run()} titulo="Marca-texto" Icone={Highlighter} />
      <Separador />
      <Botao ativo={e.lista} onClick={() => c().toggleBulletList().run()} titulo="Lista" Icone={List} />
      <Botao
        ativo={e.numerada}
        onClick={() => c().toggleOrderedList().run()}
        titulo="Lista numerada"
        Icone={ListOrdered}
      />
      <Botao ativo={e.checklist} onClick={() => c().toggleTaskList().run()} titulo="Checklist" Icone={ListChecks} />
      <Botao ativo={e.citacao} onClick={() => c().toggleBlockquote().run()} titulo="Citação" Icone={Quote} />
      <Separador />
      <Botao
        ativo={e.codigoLinha}
        onClick={() => c().toggleCode().run()}
        titulo="Código no meio do texto"
        Icone={Code}
      />
      <Botao
        ativo={e.blocoCodigo}
        onClick={() => c().toggleCodeBlock().run()}
        titulo="Bloco de código"
        Icone={SquareCode}
      />
      {e.blocoCodigo && (
        <select
          value={e.linguagem}
          onChange={(ev) => c().updateAttributes('codeBlock', { language: ev.target.value }).run()}
          className="rounded-lg border border-line bg-card px-2 py-1 text-xs font-medium shrink-0 max-md:min-h-10"
          title="Linguagem do código"
        >
          {LINGUAGENS.map((l) => (
            <option key={l.valor} value={l.valor}>
              {l.nome}
            </option>
          ))}
        </select>
      )}
      <Botao
        ativo={e.tabela}
        onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        titulo="Inserir tabela"
        Icone={Table}
      />
      {e.tabela && (
        <>
          <Botao onClick={() => c().addRowAfter().run()} titulo="Adicionar linha" Icone={Rows3} />
          <Botao onClick={() => c().addColumnAfter().run()} titulo="Adicionar coluna" Icone={Columns3} />
          <Botao onClick={() => c().deleteTable().run()} titulo="Apagar tabela" Icone={Trash2} />
        </>
      )}
      <Separador />
      <button
        type="button"
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => {
          const { from, to } = editor.state.selection
          onCriarCard(editor.state.doc.textBetween(from, to, ' ').trim())
        }}
        title="Criar flashcard com o texto selecionado"
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-accent hover:bg-accent/10 shrink-0 max-md:min-h-10"
      >
        <Layers size={16} /> <span className="hidden sm:inline">Flashcard</span>
      </button>
      <div className="ml-auto flex shrink-0">
        <Botao desligado={!e.podeDesfazer} onClick={() => c().undo().run()} titulo="Desfazer (Ctrl+Z)" Icone={Undo2} />
        <Botao desligado={!e.podeRefazer} onClick={() => c().redo().run()} titulo="Refazer (Ctrl+Y)" Icone={Redo2} />
      </div>
    </div>
  )
}

function Botao({ ativo, desligado, onClick, titulo, Icone }) {
  return (
    <button
      type="button"
      // onMouseDown + preventDefault: clicar no botão não tira o cursor do texto
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={onClick}
      disabled={desligado}
      title={titulo}
      aria-label={titulo}
      aria-pressed={ativo}
      className={`rounded-lg p-1.5 transition-colors disabled:opacity-30 shrink-0 max-md:p-3 ${
        ativo ? 'bg-primary/15 text-primary' : 'text-fg/70 hover:bg-line/60 hover:text-fg'
      }`}
    >
      <Icone size={17} />
    </button>
  )
}

function Separador() {
  return <span className="mx-0.5 h-5 w-px bg-line shrink-0" />
}

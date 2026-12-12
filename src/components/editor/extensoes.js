import StarterKit from '@tiptap/starter-kit'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import Highlight from '@tiptap/extension-highlight'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { Placeholder } from '@tiptap/extensions'
import { createLowlight } from 'lowlight'
import c from 'highlight.js/lib/languages/c'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import javascript from 'highlight.js/lib/languages/javascript'
import bash from 'highlight.js/lib/languages/bash'
import json from 'highlight.js/lib/languages/json'

// Só registra as linguagens que você usa (registrar todas deixaria o app pesado)
const lowlight = createLowlight()
lowlight.register({ c, python, sql, javascript, bash, json })

export const LINGUAGENS = [
  { valor: 'c', nome: 'C' },
  { valor: 'python', nome: 'Python' },
  { valor: 'sql', nome: 'SQL' },
  { valor: 'javascript', nome: 'JavaScript' },
  { valor: 'bash', nome: 'Terminal' },
  { valor: 'json', nome: 'JSON' },
  { valor: 'plaintext', nome: 'Texto' },
]

export const extensoes = [
  StarterKit.configure({
    codeBlock: false, // trocado pelo CodeBlockLowlight (com cores)
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true },
  }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Highlight,
  TableKit.configure({ table: { resizable: false } }),
  CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'c', enableTabIndentation: true, tabSize: 4 }),
  Placeholder.configure({
    placeholder: 'Escreva aqui… Atalhos: "# " título, "- " lista, "[ ] " checklist, "```c " código em C',
  }),
]

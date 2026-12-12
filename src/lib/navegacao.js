import { Bell, Sun, Timer, BookOpen, NotebookPen, KanbanSquare, CalendarDays, Layers, FolderOpen } from 'lucide-react'

// Uma lista só, usada pela barra lateral, pela barra do celular e pelas rotas
export const PAGINAS = [
  { to: '/', label: 'Hoje', icone: Sun },
  { to: '/notificacoes', label: 'Notificações', icone: Bell },
  {
    to: '/materias',
    label: 'Matérias',
    icone: BookOpen,
    fase: 2,
    itens: ['Cada matéria com cor e emoji', 'Notas e arquivos agrupados por matéria'],
  },
  {
    to: '/notas',
    label: 'Notas',
    icone: NotebookPen,
    fase: 2,
    itens: [
      'Editor com títulos, listas e checklist',
      'Código com cores (C, Python, SQL)',
      'Salvamento automático',
      'Busca rápida com Ctrl+K',
    ],
  },
  {
    to: '/tarefas',
    label: 'Tarefas',
    icone: KanbanSquare,
    fase: 3,
    itens: ['Quadro A fazer / Fazendo / Feito', 'Arrastar e soltar', 'Prazo e prioridade'],
  },
  {
    to: '/calendario',
    label: 'Calendário',
    icone: CalendarDays,
    fase: 3,
    itens: ['Provas, atividades e prazos da faculdade', 'Visão do mês e da semana', 'Cores por matéria'],
  },
  { to: '/flashcards', label: 'Flashcards', icone: Layers },
  { to: '/foco', label: 'Foco', icone: Timer },
  { to: '/arquivos', label: 'Arquivos', icone: FolderOpen },
]

// No celular cabem 4 atalhos + o botão "Mais"
export const ATALHOS_CELULAR = ['/', '/notas', '/tarefas', '/calendario']

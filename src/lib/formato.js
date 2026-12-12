// "agora", "há 5 min", "ontem", "12 de dez"
export function tempoRelativo(dataISO) {
  const data = new Date(dataISO)
  const segundos = (Date.now() - data.getTime()) / 1000
  if (segundos < 60) return 'agora'
  if (segundos < 3600) return `há ${Math.floor(segundos / 60)} min`
  if (segundos < 86400) return `há ${Math.floor(segundos / 3600)} h`
  if (segundos < 172800) return 'ontem'
  return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

export function diasRestantesLixeira(excluidaEm) {
  const passados = (Date.now() - new Date(excluidaEm).getTime()) / 86400000
  return Math.max(0, Math.ceil(30 - passados))
}

// Trecho do texto em volta da palavra buscada
export function trecho(texto = '', termo = '', tamanho = 90) {
  const i = texto.toLowerCase().indexOf(termo.toLowerCase())
  if (i < 0) return texto.slice(0, tamanho)
  const inicio = Math.max(0, i - 30)
  return (inicio > 0 ? '…' : '') + texto.slice(inicio, inicio + tamanho)
}

export const CORES_MATERIA = ['#7DD3FC', '#86EFAC', '#FDE68A', '#FCA5A5', '#C4B5FD', '#F9A8D4']
export const EMOJIS_MATERIA = [
  '📘',
  '📗',
  '📕',
  '📙',
  '💻',
  '🧮',
  '🗄️',
  '🐍',
  '🌐',
  '🔐',
  '🧠',
  '📊',
  '🧪',
  '📐',
  '⚙️',
  '🎯',
  '✏️',
  '💡',
  '🎓',
  '📝',
  '🗂️',
  '🔬',
  '🧾',
  '🚀',
]

// ---------- DATAS ----------
// "2026-12-10" no fuso do seu computador (o truque do 'sv-SE' é que ele já vem nesse formato)
export const chaveDia = (data) => new Date(data).toLocaleDateString('sv-SE')
export const hojeISO = () => chaveDia(new Date())

export function somarDias(chave, dias) {
  const d = new Date(chave + 'T12:00')
  d.setDate(d.getDate() + dias)
  return chaveDia(d)
}

// Quantos dias faltam até a data (0 = hoje, -1 = ontem)
export function diasAte(chave) {
  return Math.round((new Date(chave + 'T12:00') - new Date(hojeISO() + 'T12:00')) / 86400000)
}

export function textoPrazo(chave) {
  const d = diasAte(chave)
  if (d < -1) return `atrasada ${-d} dias`
  if (d === -1) return 'era ontem'
  if (d === 0) return 'hoje'
  if (d === 1) return 'amanhã'
  if (d < 7) return `em ${d} dias`
  return new Date(chave + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

export const PRIORIDADES = {
  alta: { nome: 'Alta', cor: 'text-danger', fundo: 'bg-danger/12' },
  media: { nome: 'Média', cor: 'text-warning', fundo: 'bg-warning/12' },
  baixa: { nome: 'Baixa', cor: 'text-muted', fundo: 'bg-line/60' },
}

export const TIPOS_EVENTO = {
  prova: { nome: 'Prova', emoji: '📝', cor: '#FF453A' },
  atividade: { nome: 'Atividade', emoji: '📚', cor: '#5B7FFF' },
  prazo: { nome: 'Prazo', emoji: '⏰', cor: '#FF9F0A' },
  aula: { nome: 'Aula', emoji: '🎓', cor: '#34C759' },
  outro: { nome: 'Outro', emoji: '📌', cor: '#98989D' },
}

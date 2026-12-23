import { supabase } from './supabase'

// Todas as conversas com o banco ficam aqui. As telas só chamam estas funções.
// Cada função devolve os dados ou "lança" o erro (pra tela mostrar um aviso).

function checar({ data, error }) {
  if (error) throw error
  return data
}

// ---------- MATÉRIAS ----------
export async function listarMaterias() {
  return checar(await supabase.from('materias').select('*').order('ordem').order('criado_em'))
}

export async function criarMateria(materia) {
  return checar(await supabase.from('materias').insert(materia).select().single())
}

export async function atualizarMateria(id, mudancas) {
  return checar(await supabase.from('materias').update(mudancas).eq('id', id))
}

export async function excluirMateria(id) {
  return checar(await supabase.from('materias').delete().eq('id', id))
}

// ---------- NOTAS ----------
// Pra lista não precisa do "conteudo" (que é pesado), só do texto pra prévia
const CAMPOS_LISTA = 'id, titulo, texto, materia_id, tags, fixada, favorita, excluida_em, atualizado_em'

export async function listarNotas() {
  return checar(
    await supabase.from('notas').select(CAMPOS_LISTA).order('atualizado_em', { ascending: false }).limit(300),
  )
}

export async function buscarNota(id) {
  return checar(await supabase.from('notas').select('*').eq('id', id).maybeSingle())
}

export async function criarNota(nota) {
  return checar(await supabase.from('notas').insert(nota))
}

export async function atualizarNota(id, mudancas) {
  return checar(await supabase.from('notas').update(mudancas).eq('id', id))
}

export async function excluirNotaDeVez(id) {
  return checar(await supabase.from('notas').delete().eq('id', id))
}

// Apaga de vez o que está na lixeira há mais de 30 dias
export async function limparLixeiraAntiga() {
  const limite = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  return checar(await supabase.from('notas').delete().lt('excluida_em', limite))
}

export async function ultimaNota() {
  return checar(
    await supabase
      .from('notas')
      .select('id, titulo, materia_id, atualizado_em')
      .is('excluida_em', null)
      .order('atualizado_em', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
}

// Busca do Ctrl+K: procura no título e no texto
export async function pesquisarNotas(termo) {
  // Tira caracteres que confundem a busca
  const limpo = termo.replace(/[,()%*\\:"]/g, ' ').trim()
  if (!limpo) return []

  // Duas buscas simples (uma no título, outra no texto) em vez de um .or() com texto montado à mão:
  // assim o que a pessoa digita nunca vira parte da "sintaxe" do filtro, só o valor procurado.
  const buscarEm = async (coluna) =>
    checar(
      await supabase
        .from('notas')
        .select('id, titulo, texto, materia_id, atualizado_em')
        .is('excluida_em', null)
        .ilike(coluna, `%${limpo}%`)
        .order('atualizado_em', { ascending: false })
        .limit(8),
    )
  const [porTitulo, porTexto] = await Promise.all([buscarEm('titulo'), buscarEm('texto')])

  // Junta as duas listas sem repetir a mesma nota, mais recentes primeiro, no máximo 8
  const unicas = new Map([...porTitulo, ...porTexto].map((n) => [n.id, n]))
  return [...unicas.values()].sort((x, y) => (x.atualizado_em < y.atualizado_em ? 1 : -1)).slice(0, 8)
}

// Quantas notas cada matéria tem: { idDaMateria: 3, ... }
export async function contarNotasPorMateria() {
  const linhas = checar(await supabase.from('notas').select('materia_id').is('excluida_em', null))
  const contagem = {}
  for (const { materia_id } of linhas) {
    if (materia_id) contagem[materia_id] = (contagem[materia_id] || 0) + 1
  }
  return contagem
}

// ---------- TAREFAS ----------
export async function listarTarefas() {
  return checar(await supabase.from('tarefas').select('*').order('ordem'))
}

export async function criarTarefa(tarefa) {
  return checar(await supabase.from('tarefas').insert(tarefa).select().single())
}

export async function atualizarTarefa(id, mudancas) {
  return checar(await supabase.from('tarefas').update(mudancas).eq('id', id))
}

export async function excluirTarefa(id) {
  return checar(await supabase.from('tarefas').delete().eq('id', id))
}

// ---------- EVENTOS (calendário) ----------
export async function listarEventos(inicioISO, fimISO) {
  return checar(
    await supabase.from('eventos').select('*').gte('inicio', inicioISO).lt('inicio', fimISO).order('inicio'),
  )
}

export async function criarEvento(evento) {
  return checar(await supabase.from('eventos').insert(evento).select().single())
}

export async function atualizarEvento(id, mudancas) {
  return checar(await supabase.from('eventos').update(mudancas).eq('id', id))
}

export async function excluirEvento(id) {
  return checar(await supabase.from('eventos').delete().eq('id', id))
}

// ---------- SESSÕES DE ESTUDO (Pomodoro) ----------
export async function registrarSessao(sessao) {
  return checar(await supabase.from('sessoes_estudo').insert(sessao))
}

export async function listarSessoes(desdeISO) {
  return checar(
    await supabase
      .from('sessoes_estudo')
      .select('materia_id, inicio, duracao_min')
      .gte('inicio', desdeISO)
      .order('inicio'),
  )
}

// ---------- XP: total de minutos de todo o histórico ----------
// Soma duracao_min de todas as sessoes_estudo do usuário.
// O Supabase devolve no máximo 1000 linhas por consulta, então busca em páginas
// com .range() até não haver mais linhas. .order('id') garante que não repete nem
// pula nenhuma linha entre páginas. Qualquer página com erro lança o erro (nunca
// devolve soma parcial).
export async function totalMinutosEstudo() {
  let total = 0
  let from = 0
  const tamanhoPagina = 1000

  while (true) {
    const { data, error } = await supabase
      .from('sessoes_estudo')
      .select('duracao_min')
      .order('id')
      .range(from, from + tamanhoPagina - 1)

    if (error) throw error
    if (!data || data.length === 0) break

    for (const { duracao_min } of data) {
      total += duracao_min || 0
    }

    if (data.length < tamanhoPagina) break
    from += tamanhoPagina
  }

  return total
}

// ---------- FLASHCARDS ----------
export async function listarFlashcards() {
  return checar(await supabase.from('flashcards').select('*').order('criado_em', { ascending: false }))
}

export async function contarFlashcardsParaHoje(hoje) {
  const { count, error } = await supabase
    .from('flashcards')
    .select('id', { count: 'exact', head: true })
    .lte('proxima_revisao', hoje)
  if (error) throw error
  return count || 0
}

export async function criarFlashcard(card) {
  return checar(await supabase.from('flashcards').insert(card).select().single())
}

export async function atualizarFlashcard(id, mudancas) {
  return checar(await supabase.from('flashcards').update(mudancas).eq('id', id))
}

export async function excluirFlashcard(id) {
  return checar(await supabase.from('flashcards').delete().eq('id', id))
}

// ---------- ARQUIVOS (PDFs e imagens) ----------
export const LIMITE_ARQUIVO_MB = 25

export async function listarArquivos() {
  return checar(await supabase.from('arquivos').select('*').order('criado_em', { ascending: false }))
}

// Sobe o arquivo pro Storage e registra na tabela
export async function enviarArquivo(arquivo, userId, materia_id) {
  // O nome no Storage não pode ter acento/espaço estranho; o nome bonito fica na tabela
  const seguro = arquivo.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '_')
  const caminho = `${userId}/${crypto.randomUUID()}-${seguro}`
  const { error } = await supabase.storage
    .from('arquivos')
    .upload(caminho, arquivo, { contentType: arquivo.type || undefined })
  if (error) throw error
  try {
    return checar(
      await supabase
        .from('arquivos')
        .insert({ nome: arquivo.name, caminho, tipo: arquivo.type || null, tamanho: arquivo.size, materia_id })
        .select()
        .single(),
    )
  } catch (e) {
    await supabase.storage.from('arquivos').remove([caminho]) // não deixa arquivo órfão
    throw e
  }
}

export async function baixarArquivo(caminho) {
  const { data, error } = await supabase.storage.from('arquivos').download(caminho)
  if (error) throw error
  return data // Blob
}

export async function excluirArquivo(arq) {
  const { error } = await supabase.storage.from('arquivos').remove([arq.caminho])
  if (error) throw error
  return checar(await supabase.from('arquivos').delete().eq('id', arq.id))
}

export async function atualizarArquivo(id, mudancas) {
  return checar(await supabase.from('arquivos').update(mudancas).eq('id', id))
}

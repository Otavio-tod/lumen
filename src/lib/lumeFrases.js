/**
 * @file Frases do Lume (o vaga-lume mascote) e a lógica que escolhe qual delas falar.
 *
 * Para adicionar frases novas, basta incluir uma linha numa das listas
 * (`GERAIS`, `AO_CONCLUIR` ou `AO_FOCAR`). Nenhum outro arquivo precisa mudar.
 *
 * Quase tudo aqui são funções puras (mesma entrada, mesma saída, sem mexer na tela),
 * o que facilita testar. A exceção é `avisarLume`, que usa o `window`.
 */
import { diasAte } from './formato'

/** Nome do aviso disparado quando uma tarefa é concluída (o Lume escuta e comemora). */
export const EVENTO_TAREFA = 'lumen:tarefa-concluida'

/** Nome do aviso que o Pomodoro já dispara quando um tempo de estudo é salvo. */
export const EVENTO_SESSAO = 'lumen:sessao'

/**
 * Avisa as outras partes do app (e o Lume, se ele estiver na tela) que algo aconteceu.
 * É um "grito" pelo navegador: quem não estiver escutando simplesmente ignora.
 *
 * @param {string} nome Nome do aviso, por exemplo `EVENTO_TAREFA`.
 * @returns {void}
 * @example
 * avisarLume(EVENTO_TAREFA) // o Lume dá um pulinho e comemora
 */
export const avisarLume = (nome) => window.dispatchEvent(new Event(nome))

/** Frases soltas, sem depender do que está acontecendo. */
export const GERAIS = [
  'Acendi a luz. Agora é com você!',
  'Um tópico por vez. Eu também voo uma asa de cada vez... mentira, são as duas.',
  'Bug é só um colega meu que entrou no código.',
  'Errou? Ótimo, agora você sabe um jeito que não funciona.',
  '25 minutinhos de foco. Eu fico aqui brilhando.',
  'Água primeiro, código depois!',
  'Ponto e vírgula esquecido acontece nas melhores famílias.',
  'Hoje um pouquinho, amanhã um tantão.',
  'Se explicar pra mim, você aprendeu. Sou ótimo ouvinte.',
  'Estudou hoje? Meu bumbum até acendeu!',
]

/** Frases de comemoração quando uma tarefa é concluída. */
export const AO_CONCLUIR = [
  'Mais uma pra conta! ✨',
  'Concluída! Meu bumbum até acendeu.',
  'Isso! Um passinho de cada vez.',
  'Boa! Respira e escolhe a próxima.',
]

/** Frases quando um tempo de estudo é salvo (inclusive se o foco foi encerrado antes do fim). */
export const AO_FOCAR = [
  'Mais um bloco de estudo salvo. Cada minuto conta!',
  'Brilhou! Seu tempo de estudo foi salvo.',
  'Boa! Agora respira um pouquinho.',
]

/**
 * Limita o tamanho de um título pra caber no balão de fala.
 *
 * @param {string} [texto] Título original (aceita vazio ou `undefined`).
 * @returns {string} O título sem espaços nas pontas, com no máximo 40 caracteres
 *   (se passar disso, corta e termina com "...").
 */
const recortar = (texto) => {
  const t = String(texto || '').trim()
  return t.length > 40 ? t.slice(0, 37) + '...' : t
}

/**
 * Procura a tarefa pendente com o prazo mais perto (hoje ou no futuro).
 *
 * Tarefas atrasadas, concluídas ou sem prazo ficam de fora. As atrasadas são
 * ignoradas de propósito: o Lume incentiva, não cobra.
 *
 * @param {Array<{status: string, prazo: (string|null), titulo: string}>|null|undefined} tarefas
 *   Lista de tarefas. `prazo` é uma data `AAAA-MM-DD`. Aceita `null`/`undefined` (ainda carregando).
 * @returns {{dias: number, titulo: string}|null|undefined}
 *   - `undefined`: a lista ainda não carregou;
 *   - `null`: carregou, mas não há nenhuma tarefa que sirva;
 *   - objeto: quantos dias faltam (0 = hoje) e o título da tarefa.
 * @example
 * // Se hoje é 20/12/2026:
 * proximoPrazoDe([{ status: 'a_fazer', prazo: '2027-02-01', titulo: 'Prova' }])
 * // => { dias: 43, titulo: 'Prova' }
 */
export function proximoPrazoDe(tarefas) {
  if (!tarefas) return undefined
  let melhor = null
  for (const t of tarefas) {
    if (t.status === 'feito' || !t.prazo) continue
    const dias = diasAte(t.prazo)
    if (dias < 0) continue
    if (!melhor || dias < melhor.dias) melhor = { dias, titulo: t.titulo }
  }
  return melhor
}

/**
 * Dados do momento que o Lume usa pra comentar. Tudo é opcional: o que não vier
 * (ou vier `undefined`, ainda carregando) simplesmente não gera frase.
 *
 * @typedef {Object} ContextoLume
 * @property {number} [hora] Hora do dia, de 0 a 23. Se faltar, usa a hora atual.
 * @property {{dias: number, titulo: string}|null} [proximoPrazo] Veja `proximoPrazoDe`.
 * @property {number} [minutosHoje] Minutos estudados hoje (0 = ainda não estudou).
 * @property {number} [pctMeta] Porcentagem da meta semanal já cumprida, de 0 a 100.
 * @property {number} [pendentes] Quantidade de tarefas ainda não concluídas.
 */

/**
 * Monta a lista de frases que fazem sentido agora, de acordo com o contexto.
 *
 * Regras: madrugada (antes das 5h), prazo hoje/amanhã/em até 14 dias, minutos estudados
 * hoje (se for zero, só convida, sem cobrar), meta semanal (50% ou mais) e zero pendentes.
 *
 * @param {ContextoLume} [contexto] O que o app sabe sobre o seu dia.
 * @returns {string[]} Frases possíveis. Vazia se nada se aplica.
 * @example
 * frasesDoMomento({ hora: 2, minutosHoje: 0 }).length // => 2 (madrugada + convite pra estudar)
 */
export function frasesDoMomento(contexto = {}) {
  const hora = contexto.hora ?? new Date().getHours()
  const lista = []

  if (hora < 5) lista.push('Já é madrugada. Dormir também é estudar: é quando o cérebro guarda o que você aprendeu.')

  const p = contexto.proximoPrazo
  const nome = p ? recortar(p.titulo) : ''
  if (p && nome) {
    if (p.dias === 0) lista.push(`Hoje é o prazo de "${nome}". Um pedacinho agora já ajuda!`)
    else if (p.dias === 1) lista.push(`"${nome}" vence amanhã. Que tal adiantar um pouco hoje?`)
    else if (p.dias <= 14) lista.push(`Faltam ${p.dias} dias para "${nome}". Um pouquinho por dia já ajuda!`)
  }

  if (typeof contexto.minutosHoje === 'number') {
    if (contexto.minutosHoje > 0) lista.push(`Hoje você já estudou ${contexto.minutosHoje} min. Bom ritmo!`)
    else lista.push('Que tal só 5 minutinhos de foco? Sem pressa, eu espero aqui brilhando.')
  }

  if (typeof contexto.pctMeta === 'number') {
    if (contexto.pctMeta >= 100) lista.push('Meta da semana batida! Meu bumbum tá no máximo!')
    else if (contexto.pctMeta >= 50) lista.push('Mais da metade da meta da semana. Falta pouco!')
  }

  if (contexto.pendentes === 0) lista.push('Nenhuma tarefa pendente. Respira, você merece.')

  return lista
}

/**
 * Sorteia uma frase da lista, evitando repetir a última que foi dita.
 *
 * @param {string[]} lista Frases possíveis (precisa ter pelo menos 1).
 * @param {(string|null)} ultima Última frase dita (ou `null` se ainda não houve).
 * @returns {string} Uma frase da lista. Só repete a última se ela for a única opção.
 */
export function sortear(lista, ultima) {
  const opcoes = lista.filter((f) => f !== ultima)
  const base = opcoes.length ? opcoes : lista
  return base[Math.floor(Math.random() * base.length)]
}

/**
 * Escolhe a frase quando o Lume é clicado.
 *
 * Em 70% das vezes fala algo do momento (se houver alguma frase pra isso);
 * no resto das vezes, uma frase geral. Nunca repete a última.
 *
 * @param {ContextoLume} [contexto] O que o app sabe sobre o seu dia.
 * @param {(string|null)} ultima Última frase dita, pra não repetir.
 * @returns {string} A frase a mostrar no balão.
 */
export function escolherFrase(contexto, ultima) {
  const doMomento = frasesDoMomento(contexto)
  const usarMomento = doMomento.length > 0 && Math.random() < 0.7
  let lista = usarMomento ? doMomento : GERAIS
  // Só tinha a frase que ele acabou de dizer? Então usa uma geral
  if (lista.every((f) => f === ultima)) lista = GERAIS
  return sortear(lista, ultima)
}

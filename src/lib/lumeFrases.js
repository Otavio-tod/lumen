// Frases do Lume e a lógica que escolhe qual falar.
// Pra adicionar frases novas, é só colocar mais uma linha numa das listas abaixo.
import { diasAte } from './formato'

// Avisos entre telas: quem conclui uma tarefa "grita" o evento, e o Lume (se estiver na tela) reage
export const EVENTO_TAREFA = 'lumen:tarefa-concluida'
// Já existia: o Pomodoro dispara quando um tempo de estudo é salvo
export const EVENTO_SESSAO = 'lumen:sessao'
export const avisarLume = (nome) => window.dispatchEvent(new Event(nome))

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

export const AO_CONCLUIR = [
  'Mais uma pra conta! ✨',
  'Concluída! Meu bumbum até acendeu.',
  'Isso! Um passinho de cada vez.',
  'Boa! Respira e escolhe a próxima.',
]

export const AO_FOCAR = [
  'Mais um bloco de estudo salvo. Cada minuto conta!',
  'Brilhou! Seu tempo de estudo foi salvo.',
  'Boa! Agora respira um pouquinho.',
]

// Título muito grande atrapalha o balão
const recortar = (texto) => {
  const t = String(texto || '').trim()
  return t.length > 40 ? t.slice(0, 37) + '...' : t
}

// A tarefa pendente com o prazo mais perto (hoje ou no futuro). Atrasadas ficam de fora de propósito:
// o Lume não cobra. undefined = ainda carregando, null = não tem nenhuma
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

// contexto (tudo opcional; o que faltar, simplesmente não gera frase):
// { hora, proximoPrazo: {dias, titulo}, minutosHoje, pctMeta (0 a 100), pendentes }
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

// Sorteia uma frase da lista, sem repetir a última que foi dita
export function sortear(lista, ultima) {
  const opcoes = lista.filter((f) => f !== ultima)
  const base = opcoes.length ? opcoes : lista
  return base[Math.floor(Math.random() * base.length)]
}

// Quando o Lume é clicado: 70% das vezes fala algo do momento (se houver), senão uma frase geral
export function escolherFrase(contexto, ultima) {
  const doMomento = frasesDoMomento(contexto)
  const usarMomento = doMomento.length > 0 && Math.random() < 0.7
  let lista = usarMomento ? doMomento : GERAIS
  // Só tinha a frase que ele acabou de dizer? Então usa uma geral
  if (lista.every((f) => f === ultima)) lista = GERAIS
  return sortear(lista, ultima)
}

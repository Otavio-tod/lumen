import { hojeISO, somarDias, chaveDia } from './formato'

// ---------- Revisão espaçada (versão simples do algoritmo do Anki) ----------
// Quanto mais fácil, mais tempo até ver o cartão de novo.
export function proximaRevisao(card, resposta) {
  let { intervalo_dias: intervalo, facilidade } = card
  if (resposta === 'errei') {
    intervalo = 0 // volta hoje mesmo
    facilidade = Math.max(1.3, facilidade - 0.2)
  } else if (resposta === 'dificil') {
    intervalo = Math.max(1, Math.round(intervalo * 1.2))
    facilidade = Math.max(1.3, facilidade - 0.15)
  } else {
    intervalo = intervalo === 0 ? 3 : Math.round(intervalo * facilidade)
    facilidade = Math.min(3, facilidade + 0.1)
  }
  return {
    intervalo_dias: intervalo,
    facilidade: Math.round(facilidade * 100) / 100,
    proxima_revisao: somarDias(hojeISO(), intervalo),
    revisoes: card.revisoes + 1,
  }
}

export function textoIntervalo(dias) {
  if (dias === 0) return 'hoje'
  if (dias === 1) return '1 dia'
  if (dias < 30) return `${dias} dias`
  return `${Math.round(dias / 30)} mês`
}

// ---------- Estatísticas ----------
export function minutosPorDia(sessoes) {
  const mapa = {}
  for (const s of sessoes) {
    const dia = chaveDia(s.inicio)
    mapa[dia] = (mapa[dia] || 0) + s.duracao_min
  }
  return mapa
}

// Dias seguidos estudando (conta até hoje; se hoje ainda não estudou, conta até ontem)
export function sequencia(porDia) {
  let dia = hojeISO()
  if (!porDia[dia]) dia = somarDias(dia, -1)
  let total = 0
  while (porDia[dia]) {
    total++
    dia = somarDias(dia, -1)
  }
  return total
}

/**
 * Soma os minutos estudados na semana atual, de segunda-feira até hoje.
 * É a mesma conta da barra "Meta da semana" (o domingo conta como o último dia da semana).
 *
 * @param {Record<string, number>} porDia Minutos por dia, com a data `AAAA-MM-DD` como chave
 *   (é o que `minutosPorDia` devolve).
 * @returns {number} Total de minutos de segunda até hoje.
 * @example
 * // Numa quarta-feira (23/12/2026), soma segunda, terça e quarta:
 * minutosNaSemana({ '2026-12-21': 30, '2026-12-22': 45, '2026-12-23': 25 }) // => 100
 */
export function minutosNaSemana(porDia) {
  const hoje = hojeISO()
  // getDay(): domingo = 0. Esta conta faz segunda = 0 e domingo = 6
  const diasDesdeSegunda = (new Date(hoje + 'T12:00').getDay() + 6) % 7
  let minutos = 0
  for (let i = 0; i <= diasDesdeSegunda; i++) {
    minutos += porDia[somarDias(hoje, -i)] || 0
  }
  return minutos
}

export function formatarMinutos(min) {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h ${m}min` : `${h}h`
}

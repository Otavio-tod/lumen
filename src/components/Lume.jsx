// Lume, o vaga-lume mascote. As animações estão no index.css (classes lume-...)
import { useEffect, useState } from 'react'

const FRASES = [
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

export function Lume({ tamanho = 120 }) {
  // qual frase está no balão (null = balão fechado)
  const [indice, setIndice] = useState(null)
  const [ultima, setUltima] = useState(-1)

  function falar() {
    // sorteia uma frase diferente da anterior
    let novo = Math.floor(Math.random() * (FRASES.length - 1))
    if (novo >= ultima && ultima >= 0) novo += 1
    setUltima(novo)
    setIndice(novo)
  }

  // o balão some depois de 4 segundos; um novo clique reinicia a contagem
  useEffect(() => {
    if (indice === null) return
    const timer = setTimeout(() => setIndice(null), 4000)
    return () => clearTimeout(timer)
  }, [indice])

  return (
    <div className="relative shrink-0">
      <button type="button" onClick={falar} className="block cursor-pointer rounded-full" aria-label="Falar com o Lume">
        <svg
          className="lume"
          width={tamanho}
          height={tamanho}
          viewBox="0 0 120 120"
          aria-hidden="true"
        >
          {/* brilho */}
          <circle className="lume-brilho" cx="60" cy="86" r="30" fill="#FFC93C" opacity="0.3" />

          {/* asas */}
          <ellipse className="lume-asa lume-asa-esq" cx="34" cy="58" rx="22" ry="12" fill="#BFE9E2" stroke="#0B6E67" strokeWidth="2" />
          <ellipse className="lume-asa lume-asa-dir" cx="86" cy="58" rx="22" ry="12" fill="#BFE9E2" stroke="#0B6E67" strokeWidth="2" />

          {/* antenas */}
          <path d="M50 24 Q44 10 34 12 M70 24 Q76 10 86 12" fill="none" stroke="#0B6E67" strokeWidth="3" strokeLinecap="round" />
          <circle cx="34" cy="12" r="4" fill="#FFC93C" />
          <circle cx="86" cy="12" r="4" fill="#FFC93C" />

          {/* bumbum que acende */}
          <ellipse cx="60" cy="84" rx="19" ry="21" fill="#FFC93C" />

          {/* cabeça e corpo */}
          <ellipse cx="60" cy="48" rx="28" ry="26" fill="#0B6E67" />

          {/* olhos */}
          <g className="lume-olhos">
            <circle cx="49" cy="45" r="8" fill="#FFFFFF" />
            <circle cx="71" cy="45" r="8" fill="#FFFFFF" />
            <circle cx="50" cy="46" r="4" fill="#171A19" />
            <circle cx="70" cy="46" r="4" fill="#171A19" />
          </g>

          {/* sorriso */}
          <path d="M52 60 Q60 67 68 60" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </button>
      <div role="status" className="absolute right-0 top-full z-10 mt-1 w-56">
        {indice !== null && (
          <p className="sombra rounded-2xl border border-line bg-card px-3 py-2 text-sm text-fg">{FRASES[indice]}</p>
        )}
      </div>
    </div>
  )
}

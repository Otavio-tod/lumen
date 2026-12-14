// Lume, o vaga-lume mascote. As animações estão no index.css (classes lume-...)
export function Lume({ tamanho = 120 }) {
  return (
    <svg
      className="lume"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Lume, o vaga-lume"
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
  )
}

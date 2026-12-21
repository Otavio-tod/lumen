// Medalhas desenhadas em SVG, uma para cada faixa de nível (não dependem do emoji do aparelho)
const DESENHOS = {
  faisca: (
    <>
      <path d="M32 14 C34 26 38 30 50 32 C38 34 34 38 32 50 C30 38 26 34 14 32 C26 30 30 26 32 14Z" fill="#FFD166" />
      <circle cx="47" cy="17" r="3" fill="#fff" />
      <circle cx="18" cy="46" r="2" fill="#fff" />
    </>
  ),
  vagalume: (
    <>
      <circle cx="32" cy="42" r="14" fill="#FFD166" opacity=".3" />
      <ellipse cx="20" cy="31" rx="11" ry="6" transform="rotate(25 20 31)" fill="#CFF5EE" />
      <ellipse cx="44" cy="31" rx="11" ry="6" transform="rotate(-25 44 31)" fill="#CFF5EE" />
      <ellipse cx="32" cy="42" rx="8" ry="10" fill="#FFD166" />
      <circle cx="32" cy="27" r="9" fill="#2A1D66" />
      <circle cx="29" cy="26" r="2" fill="#fff" />
      <circle cx="35" cy="26" r="2" fill="#fff" />
      <path d="M28 19 Q25 12 20 13 M36 19 Q39 12 44 13" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  lanterna: (
    <>
      <path d="M24 17 Q32 7 40 17" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <rect x="21" y="17" width="22" height="6" rx="2" fill="#fff" />
      <rect x="23" y="23" width="18" height="24" rx="4" fill="#FFD166" />
      <path d="M32 29 C37 35 38 38 35 41 C33 43 30 43 28 40 C27 36 30 34 32 29Z" fill="#E4572E" />
      <rect x="19" y="47" width="26" height="6" rx="2" fill="#fff" />
    </>
  ),
  farol: (
    <>
      <path d="M26 19 L8 12 V28Z M38 19 L56 12 V28Z" fill="#FFD166" opacity=".55" />
      <path d="M27 25 H37 L41 52 H23Z" fill="#fff" />
      <path d="M26 33 H38 L39 39 H25Z" fill="#E4572E" />
      <rect x="26" y="15" width="12" height="10" fill="#FFD166" />
      <path d="M24 15 L32 8 L40 15Z" fill="#E4572E" />
      <rect x="18" y="52" width="28" height="4" rx="2" fill="#fff" />
    </>
  ),
  constelacao: (
    <>
      <path d="M13 43 L25 26 L36 37 L50 17 M36 37 L47 48" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".7" />
      {[[13, 43, 4], [25, 26, 5], [36, 37, 4], [50, 17, 7], [47, 48, 4]].map(([x, y, r]) => (
        <path
          key={x}
          d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`}
          fill="#FFD166"
          stroke="#FFD166"
          strokeWidth="1.5"
        />
      ))}
    </>
  ),
}

// Desenho do nível dentro de uma medalha redonda com aro dourado
export function IconeNivel({ tipo, tamanho = 72 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#3A2596" stroke="#FFD166" strokeWidth="3" />
      {DESENHOS[tipo]}
    </svg>
  )
}

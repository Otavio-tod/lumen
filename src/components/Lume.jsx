import { usePreferencias } from '../lib/preferencias'
/**
 * @file Lume, o vaga-lume mascote do Lumen.
 *
 * Como ele funciona:
 * - O desenho é um SVG. As animações (flutuar, bater asa, piscar, pulo, brilho) ficam em
 *   `index.css`, nas classes que começam com `lume-`.
 * - As frases e a escolha de qual falar ficam em `lib/lumeFrases.js`.
 * - Ele reage a "avisos" do navegador (`EVENTO_TAREFA` e `EVENTO_SESSAO`), assim
 *   qualquer tela pode fazer o Lume comemorar sem precisar conhecer este componente.
 * - Expressões: normal, sonolento (0h às 4h59), feliz (2,2 s depois de uma reação)
 *   e dormindo (3 min sem nenhuma atividade).
 */
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AO_CONCLUIR,
  AO_FOCAR,
  EVENTO_SESSAO,
  EVENTO_TAREFA,
  escolherFrase,
  sortear,
} from '../lib/lumeFrases'

const SONO_APOS_MS = 3 * 60 * 1000 // sem mexer em nada por 3 min: ele cochila

/**
 * Mostra o Lume. Clicar nele abre um balão com uma frase.
 *
 * @param {Object} props
 * @param {number} [props.tamanho=120] Largura e altura do desenho, em pixels.
 * @param {number} [props.brilho] Quanto o bumbum acende, de 0 a 1 (normalmente a % da meta
 *   semanal cumprida). Se faltar ou não for número, usa 0.6. Ao comemorar, vai a 1.
 * @param {import('../lib/lumeFrases').ContextoLume} [props.contexto] Dados do dia que ele
 *   usa pra escolher as frases. Cada tela passa só o que sabe.
 * @returns {JSX.Element}
 * @example
 * <Lume tamanho={96} brilho={0.8} contexto={{ minutosHoje: 42, pendentes: 3 }} />
 */
// Só desenha o Lume se ele estiver ligado nas Configurações
export function Lume(props) {
  const { lume } = usePreferencias()
  return lume ? <LumeVivo {...props} /> : null
}

function LumeVivo({ tamanho = 120, brilho, contexto }) {
  const [balao, setBalao] = useState(null) // frase no balão (null = fechado)
  const [feliz, setFeliz] = useState(false)
  const [pulando, setPulando] = useState(false)
  const [dormindo, setDormindo] = useState(false)
  const [hora, setHora] = useState(() => new Date().getHours())

  const ultima = useRef(null) // última frase dita, pra não repetir
  const timerFeliz = useRef(null)
  const timerPulo = useRef(null)
  const ultimaAtividade = useRef(0)
  const svgRef = useRef(null)
  const pupilasRef = useRef(null)

  /** Clique no Lume: escolhe uma frase pelo contexto e abre o balão. */
  function falar() {
    const frase = escolherFrase(contexto, ultima.current)
    ultima.current = frase
    setBalao(frase)
  }

  // O balão some depois de 4 segundos; uma frase nova reinicia a contagem
  useEffect(() => {
    if (balao === null) return
    const timer = setTimeout(() => setBalao(null), 4000)
    return () => clearTimeout(timer)
  }, [balao])

  // Reage ao que acontece no app: tarefa concluída ou tempo de estudo salvo
  useEffect(() => {
    /**
     * Comemora: fala uma frase da lista, fica feliz por 2,2 s e dá um pulinho (0,6 s).
     * Se acontecer de novo no meio da comemoração, os tempos recomeçam.
     * @param {string[]} frases Frases possíveis pra essa reação.
     */
    function reagir(frases) {
      const frase = sortear(frases, ultima.current)
      ultima.current = frase
      setBalao(frase)
      setFeliz(true)
      setPulando(true)
      clearTimeout(timerPulo.current)
      timerPulo.current = setTimeout(() => setPulando(false), 600)
      clearTimeout(timerFeliz.current)
      timerFeliz.current = setTimeout(() => setFeliz(false), 2200)
    }
    const aoConcluir = () => reagir(AO_CONCLUIR)
    const aoFocar = () => reagir(AO_FOCAR)
    window.addEventListener(EVENTO_TAREFA, aoConcluir)
    window.addEventListener(EVENTO_SESSAO, aoFocar)
    return () => {
      window.removeEventListener(EVENTO_TAREFA, aoConcluir)
      window.removeEventListener(EVENTO_SESSAO, aoFocar)
      clearTimeout(timerFeliz.current)
      clearTimeout(timerPulo.current)
    }
  }, [])

  // Cochila se ninguém mexer em nada por um tempo; qualquer toque ou tecla acorda
  useEffect(() => {
    ultimaAtividade.current = Date.now()
    /** Qualquer toque, tecla ou movimento: anota a hora da atividade e acorda o Lume. */
    const acordar = () => {
      ultimaAtividade.current = Date.now()
      setDormindo(false)
    }
    const eventos = ['pointerdown', 'pointermove', 'keydown']
    eventos.forEach((e) => window.addEventListener(e, acordar, { passive: true }))
    const id = setInterval(() => {
      if (Date.now() - ultimaAtividade.current > SONO_APOS_MS) setDormindo(true)
    }, 10000)
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, acordar))
      clearInterval(id)
    }
  }, [])

  // Madrugada: fica sonolento. Confere a hora de minuto em minuto
  useEffect(() => {
    const id = setInterval(() => setHora(new Date().getHours()), 60000)
    return () => clearInterval(id)
  }, [])

  // Os olhos seguem o mouse (só com mouse, e só pra quem não pediu menos movimento)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let quadro = 0
    let ponto = null
    /**
     * Desloca as pupilas na direção do mouse (no máximo 2,5 unidades do desenho).
     * O cálculo é feito no máximo 1 vez por quadro e mexe direto no elemento, sem redesenhar o React.
     * @param {PointerEvent} e Movimento do ponteiro; só o mouse é considerado.
     */
    function mover(e) {
      if (e.pointerType !== 'mouse') return
      ponto = { x: e.clientX, y: e.clientY }
      if (quadro) return // no máximo 1 cálculo por quadro, pra não pesar
      quadro = requestAnimationFrame(() => {
        quadro = 0
        const svg = svgRef.current
        const pupilas = pupilasRef.current
        if (!svg || !pupilas || !ponto) return
        const r = svg.getBoundingClientRect()
        const dx = ponto.x - (r.left + r.width / 2)
        const dy = ponto.y - (r.top + r.height / 2)
        const dist = Math.hypot(dx, dy) || 1
        const forca = Math.min(1, dist / 200) * 2.5 // anda no máximo 2,5 unidades
        pupilas.style.transform = `translate(${(dx / dist) * forca}px, ${(dy / dist) * forca}px)`
      })
    }
    window.addEventListener('pointermove', mover, { passive: true })
    return () => {
      window.removeEventListener('pointermove', mover)
      cancelAnimationFrame(quadro)
    }
  }, [])

  const expressao = feliz ? 'feliz' : dormindo ? 'dormindo' : hora < 5 ? 'sonolento' : 'normal'
  const base = Number.isFinite(brilho) ? Math.min(1, Math.max(0, brilho)) : 0.6
  const luz = feliz ? 1 : base

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={falar}
        className={`block cursor-pointer rounded-full ${pulando ? 'lume-pulo' : ''}`}
        aria-label="Falar com o Lume"
      >
        <svg
          ref={svgRef}
          className={`lume ${expressao === 'dormindo' ? 'lume-dorme' : ''}`}
          width={tamanho}
          height={tamanho}
          viewBox="0 0 120 120"
          aria-hidden="true"
        >
          {/* brilho: quanto mais você estuda na semana, mais forte */}
          <circle className="lume-brilho" style={{ '--b': 0.15 + 0.4 * luz }} cx="60" cy="86" r="30" fill="#FFC93C" />

          {/* asas */}
          <ellipse className="lume-asa lume-asa-esq" cx="34" cy="58" rx="22" ry="12" fill="#BFE9E2" stroke="#0B6E67" strokeWidth="2" />
          <ellipse className="lume-asa lume-asa-dir" cx="86" cy="58" rx="22" ry="12" fill="#BFE9E2" stroke="#0B6E67" strokeWidth="2" />

          {/* antenas */}
          <path d="M50 24 Q44 10 34 12 M70 24 Q76 10 86 12" fill="none" stroke="#0B6E67" strokeWidth="3" strokeLinecap="round" />
          <circle cx="34" cy="12" r="4" fill="#FFC93C" />
          <circle cx="86" cy="12" r="4" fill="#FFC93C" />

          {/* bumbum que acende */}
          <ellipse cx="60" cy="84" rx="19" ry="21" fill="#FFC93C" fillOpacity={0.55 + 0.45 * luz} />

          {/* cabeça e corpo */}
          <ellipse cx="60" cy="48" rx="28" ry="26" fill="#0B6E67" />

          {/* olhos */}
          {(expressao === 'normal' || expressao === 'sonolento') && (
            <g className="lume-olhos">
              <circle cx="49" cy="45" r="8" fill="#FFFFFF" />
              <circle cx="71" cy="45" r="8" fill="#FFFFFF" />
              <g ref={pupilasRef}>
                <circle cx="50" cy="46" r="4" fill="#171A19" />
                <circle cx="70" cy="46" r="4" fill="#171A19" />
              </g>
              {expressao === 'sonolento' && (
                <>
                  {/* pálpebras caídas, da cor da cabeça */}
                  <rect x="40" y="36" width="18" height="9.5" fill="#0B6E67" />
                  <rect x="62" y="36" width="18" height="9.5" fill="#0B6E67" />
                </>
              )}
            </g>
          )}
          {expressao === 'feliz' && (
            <path d="M42 48 Q49 39 56 48 M64 48 Q71 39 78 48" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          )}
          {expressao === 'dormindo' && (
            <path d="M42 46 Q49 51 56 46 M64 46 Q71 51 78 46" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          )}

          {/* sorriso */}
          <path
            d={
              expressao === 'feliz'
                ? 'M50 58 Q60 72 70 58'
                : expressao === 'dormindo'
                  ? 'M54 62 Q60 65 66 62'
                  : 'M52 60 Q60 67 68 60'
            }
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <div role="status" className="absolute right-0 top-full z-10 mt-1 w-56">
        <AnimatePresence>
          {balao !== null && (
            <motion.p
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="sombra rounded-2xl border border-line bg-card px-3 py-2 text-sm text-fg"
            >
              {balao}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

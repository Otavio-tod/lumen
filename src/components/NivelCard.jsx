import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Play } from 'lucide-react'
import { IconeNivel } from './IconeNivel'

// Cada faixa de nível ganha um nome, do menor brilho ao maior
const TITULOS = [
  [10, 'Constelação', 'constelacao'],
  [7, 'Farol', 'farol'],
  [4, 'Lanterna', 'lanterna'],
  [2, 'Vaga-lume', 'vagalume'],
  [1, 'Faísca', 'faisca'],
]

// Frase de incentivo conforme o quanto falta para subir
function incentivo(pct, falta) {
  if (pct >= 75) return `Quase lá! Só ${falta} min de foco para subir.`
  if (pct >= 40) return `Bom ritmo. Faltam ${falta} min para o próximo nível.`
  return `Cada minuto conta. Faltam ${falta} min para subir.`
}

// Cartão de destaque com o nível, o XP e um atalho para estudar
export function NivelCard({ xp }) {
  const { nivel, xpNoNivel, xpParaProximo } = xp
  const pct = Math.floor((xpNoNivel / xpParaProximo) * 100) // para baixo: só mostra 100% se subiu
  const [, titulo, icone] = TITULOS.find(([minimo]) => nivel >= minimo)

  return (
    <motion.section whileHover={{ y: -3 }} className="nivel sombra mt-6 rounded-3xl p-5 text-white sm:p-6">
      <div className="flex items-center gap-4">
        {/* A medalha balança quando a pessoa passa o mouse ou toca */}
        <motion.span
          whileHover={{ rotate: [0, -12, 12, 0], scale: 1.1 }}
          whileTap={{ scale: 0.85 }}
          className="shrink-0 drop-shadow-lg"
        >
          <IconeNivel tipo={icone} />
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white/85">Nível {nivel}</p>
          <h2 className="text-2xl font-semibold tracking-tight">{titulo}</h2>
        </div>
        <Link
          to="/foco"
          className="hidden items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#3d2a9e] sm:flex"
        >
          <Play size={14} /> Ganhar XP
        </Link>
      </div>

      <div
        className="mt-4 h-3 overflow-hidden rounded-full bg-black/25"
        role="progressbar"
        aria-label="Progresso para o próximo nível"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className="h-full rounded-full bg-[#ffd166]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-white/90">
        <span>{incentivo(pct, xpParaProximo - xpNoNivel)}</span>
        <span className="tabular-nums">{xpNoNivel} / {xpParaProximo} XP</span>
      </div>
      <Link to="/foco" className="mt-3 flex justify-center rounded-xl bg-white py-2.5 text-sm font-semibold text-[#3d2a9e] sm:hidden">
        Ganhar XP
      </Link>
    </motion.section>
  )
}

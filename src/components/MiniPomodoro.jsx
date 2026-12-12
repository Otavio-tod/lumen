import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { usePomodoro, formatarRelogio } from '../context/PomodoroContext'

// Relógio pequeno que aparece em qualquer página enquanto o Pomodoro está ligado
export function MiniPomodoro({ celular }) {
  const pomo = usePomodoro()
  const { pathname } = useLocation()
  const ativo = pomo.rodando || pomo.restanteMs < pomo.totalMs
  const mostrar = ativo && pathname !== '/foco'

  return (
    <AnimatePresence>
      {mostrar && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className={celular ? 'fixed bottom-24 right-4 z-30 md:hidden' : 'mb-3'}
        >
          <Link
            to="/foco"
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
              pomo.fase === 'foco' ? 'bg-primary/12 text-primary' : 'bg-success/12 text-success'
            } ${celular ? 'vidro sombra border border-line' : ''}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${pomo.rodando ? 'animate-pulse' : ''} ${pomo.fase === 'foco' ? 'bg-primary' : 'bg-success'}`}
            />
            {pomo.fase === 'foco' ? 'Foco' : 'Pausa'}
            <span className="ml-auto tabular-nums">{formatarRelogio(pomo.restanteMs)}</span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

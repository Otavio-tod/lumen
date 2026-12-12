import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'

// Janela que cresce do centro (no lugar do confirm() do navegador)
export function Modal({ aberto, onFechar, children }) {
  useEffect(() => {
    if (!aberto) return
    const fecharComEsc = (e) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', fecharComEsc)
    return () => window.removeEventListener('keydown', fecharComEsc)
  }, [aberto, onFechar])

  return (
    <AnimatePresence>
      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onFechar}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className="sombra relative w-full max-w-sm rounded-2xl border border-line bg-card p-5"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Confirmar({ aberto, titulo, texto, botao = 'Confirmar', perigo, onConfirmar, onFechar }) {
  return (
    <Modal aberto={aberto} onFechar={onFechar}>
      <h2 className="text-base font-semibold">{titulo}</h2>
      {texto && <p className="mt-1.5 text-sm text-muted">{texto}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onFechar} className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-line/60">
          Cancelar
        </button>
        <button
          onClick={onConfirmar}
          className={`rounded-xl px-4 py-2 text-sm font-medium text-on-primary ${perigo ? 'bg-danger' : 'bg-primary'}`}
        >
          {botao}
        </button>
      </div>
    </Modal>
  )
}

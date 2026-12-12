import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'

const ToastContext = createContext(null)

const ICONES = {
  sucesso: <CheckCircle2 size={18} className="text-success" />,
  erro: <AlertCircle size={18} className="text-danger" />,
  info: <Info size={18} className="text-primary" />,
}

let proximoId = 1

// Avisos que sobem de baixo (no lugar do alert() do navegador)
export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([])

  const fechar = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), [])

  // acao (opcional) = { rotulo: 'Desfazer', fn: () => {...} }
  const mostrar = useCallback(
    (texto, tipo = 'info', acao) => {
      const id = proximoId++
      setAvisos((lista) => [...lista, { id, texto, tipo, acao }])
      setTimeout(() => fechar(id), acao ? 5000 : 3200)
    },
    [fechar],
  )

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        <AnimatePresence>
          {avisos.map((a) => (
            <motion.div
              key={a.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="vidro sombra pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border border-line px-4 py-3 text-sm"
              role="status"
            >
              {ICONES[a.tipo]}
              <span>{a.texto}</span>
              {a.acao && (
                <button
                  onClick={() => {
                    a.acao.fn()
                    fechar(a.id)
                  }}
                  className="ml-1 rounded-lg px-2 py-0.5 font-semibold text-primary hover:bg-primary/10"
                >
                  {a.acao.rotulo}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

import { motion } from 'motion/react'
import { Monitor, Sun, Moon } from 'lucide-react'
import { useTema } from '../context/ThemeContext'

const OPCOES = [
  { valor: 'sistema', icone: Monitor, nome: 'Sistema' },
  { valor: 'claro', icone: Sun, nome: 'Claro' },
  { valor: 'escuro', icone: Moon, nome: 'Escuro' },
]

// Botão segmentado estilo iOS; "id" diferente em cada lugar pra animação não se misturar
export function SeletorTema({ id }) {
  const { tema, setTema } = useTema()
  return (
    <div className="flex rounded-xl bg-line/60 p-1" role="radiogroup" aria-label="Tema">
      {OPCOES.map(({ valor, icone: Icone, nome }) => (
        <button
          key={valor}
          role="radio"
          aria-checked={tema === valor}
          title={nome}
          onClick={() => setTema(valor)}
          className="relative flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium"
        >
          {tema === valor && (
            <motion.span
              layoutId={`tema-${id}`}
              className="sombra absolute inset-0 rounded-lg bg-card"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <Icone size={14} className="relative" />
          <span className="relative">{nome}</span>
        </button>
      ))}
    </div>
  )
}

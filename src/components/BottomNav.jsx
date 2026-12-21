import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Ellipsis, LogOut, Search, Download, Settings } from 'lucide-react'
import { useBusca } from '../context/BuscaContext'
import { useNotificacoes } from '../context/NotificacoesContext'
import { PAGINAS, ATALHOS_CELULAR } from '../lib/navegacao'
import { SeletorTema } from './SeletorTema'

const atalhos = PAGINAS.filter((p) => ATALHOS_CELULAR.includes(p.to))
const resto = [
  ...PAGINAS.filter((p) => !ATALHOS_CELULAR.includes(p.to)),
  { to: '/baixar', label: 'Baixar app', icone: Download },
  { to: '/configuracoes', label: 'Configurações', icone: Settings },
]

// Barra de baixo estilo iPhone (só no celular) + gaveta "Mais" que dá pra arrastar pra fechar
export function BottomNav({ onSair }) {
  const [maisAberto, setMaisAberto] = useState(false)
  const { pathname } = useLocation()
  const abrirBusca = useBusca()
  const { pendentes } = useNotificacoes()
  const maisAtivo = resto.some((p) => p.to === pathname)

  return (
    <>
      <nav className="vidro pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-line md:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1.5">
          {atalhos.map(({ to, label, icone: Icone }) => (
            <NavLink key={to} to={to} end={to === '/'} className="flex-1">
              {({ isActive }) => <ItemBarra Icone={Icone} label={label} ativo={isActive} />}
            </NavLink>
          ))}
          <button className="relative flex-1" onClick={() => setMaisAberto(true)}>
            {pendentes > 0 && <span className="absolute right-1/4 top-1 h-2.5 w-2.5 rounded-full bg-danger" />}
            <ItemBarra Icone={Ellipsis} label="Mais" ativo={maisAtivo} />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {maisAberto && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              className="absolute inset-0 bg-black/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMaisAberto(false)}
            />
            <motion.div
              className="vidro pb-seguro absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-line px-4 pt-2"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_e, info) => {
                if (info.offset.y > 90 || info.velocity.y > 500) setMaisAberto(false)
              }}
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted/40" />
              <button
                onClick={() => {
                  setMaisAberto(false)
                  abrirBusca()
                }}
                className="mb-2 flex w-full items-center gap-2 rounded-2xl bg-card px-4 py-3 text-sm text-muted"
              >
                <Search size={17} /> Buscar notas e páginas
              </button>
              <div className="grid grid-cols-3 gap-2">
                {resto.map(({ to, label, icone: Icone }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMaisAberto(false)}
                    className={({ isActive }) =>
                      `flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs ${
                        isActive ? 'bg-primary/12 text-primary' : 'bg-card'
                      }`
                    }
                  >
                    <Icone size={22} />
                    {label}
                    {to === '/notificacoes' && pendentes > 0 && (
                      <span className="rounded-full bg-danger px-1.5 text-[11px] font-semibold text-on-primary">{pendentes}</span>
                    )}
                  </NavLink>
                ))}
              </div>
              <div className="mt-4">
                <SeletorTema id="celular" />
              </div>
              <button
                onClick={() => {
                  setMaisAberto(false)
                  onSair()
                }}
                className="mb-2 mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-card py-3 text-sm font-medium text-danger"
              >
                <LogOut size={17} /> Sair da conta
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

function ItemBarra({ Icone, label, ativo }) {
  return (
    <motion.div
      whileTap={{ scale: 0.9 }}
      className={`flex flex-col items-center gap-0.5 py-1 text-[11px] ${ativo ? 'text-primary' : 'text-muted'}`}
    >
      <Icone size={23} strokeWidth={ativo ? 2.3 : 1.8} />
      <span className={ativo ? 'font-medium' : ''}>{label}</span>
    </motion.div>
  )
}

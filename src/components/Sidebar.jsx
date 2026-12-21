import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { PanelLeftClose, LogOut, Search, Ellipsis, Download, Settings } from 'lucide-react'
import { PAGINAS } from '../lib/navegacao'
import { SeletorTema } from './SeletorTema'
import { MiniPomodoro } from './MiniPomodoro'
import { useAuth } from '../context/AuthContext'
import { useBusca } from '../context/BuscaContext'
import { useNotificacoes } from '../context/NotificacoesContext'

// Barra lateral flutuante estilo macOS (só no computador)
export function Sidebar({ aberta, onFechar, onSair }) {
  const { user } = useAuth()
  const abrirBusca = useBusca()
  const { pendentes } = useNotificacoes()
  const nome = user?.user_metadata?.nome || user?.email
  const [menu, setMenu] = useState(false) // menu dos três pontinhos

  return (
    <motion.aside
      initial={false}
      animate={{ x: aberta ? 0 : -290, opacity: aberta ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      className="vidro sombra fixed bottom-3 left-3 top-3 z-40 hidden w-[248px] flex-col rounded-2xl border border-line p-3 md:flex"
      aria-hidden={!aberta}
      inert={!aberta}
    >
      <div className="mb-4 flex items-center justify-between px-2 pt-1">
        <div className="flex items-center gap-2">
          <img src="/icone.svg" alt="" className="h-7 w-7" />
          <span className="text-[15px] font-semibold">Lumen</span>
        </div>
        <div className="relative ml-auto">
          <button
            onClick={() => setMenu((v) => !v)}
            className="rounded-lg p-1.5 text-muted hover:bg-line/60 hover:text-fg"
            aria-label="Mais opções"
            aria-expanded={menu}
          >
            <Ellipsis size={18} />
          </button>
          {menu && (
            <div className="sombra absolute right-0 top-9 z-10 w-44 rounded-xl border border-line bg-card p-1">
              {[['/baixar', 'Baixar app', Download], ['/configuracoes', 'Configurações', Settings]].map(([to, label, Icone]) => (
                <Link key={to} to={to} onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-line/50">
                  <Icone size={16} /> {label}
                </Link>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={onFechar}
          className="rounded-lg p-1.5 text-muted hover:bg-line/60 hover:text-fg"
          title="Esconder barra lateral"
        >
          <PanelLeftClose size={18} />
        </button>
      </div>

      <button
        onClick={abrirBusca}
        className="mb-3 flex items-center gap-2 rounded-xl border border-line bg-card/60 px-3 py-2 text-sm text-muted hover:text-fg"
      >
        <Search size={16} />
        <span className="flex-1 text-left">Buscar</span>
        <kbd className="rounded-md border border-line px-1.5 text-[11px]">Ctrl K</kbd>
      </button>

      <nav className="flex flex-1 flex-col gap-0.5">
        {PAGINAS.map(({ to, label, icone: Icone }) => (
          <NavLink key={to} to={to} end={to === '/'} className="relative block">
            {({ isActive }) => (
              <motion.div
                whileTap={{ scale: 0.97 }}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                  isActive ? 'font-medium text-primary' : 'text-fg/80 hover:bg-line/50'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-ativo"
                    className="absolute inset-0 rounded-xl bg-primary/12"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <Icone size={18} className="relative" />
                <span className="relative">{label}</span>
                {to === '/notificacoes' && pendentes > 0 && (
                  <span className="relative ml-auto rounded-full bg-danger px-1.5 text-[11px] font-semibold text-on-primary">
                    {pendentes}
                  </span>
                )}
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line pt-3">
        <MiniPomodoro />
        <SeletorTema id="sidebar" />
        <div className="flex items-center gap-2 px-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-on-primary">
            {nome?.[0]?.toUpperCase()}
          </div>
          <span className="min-w-0 flex-1 truncate text-sm">{nome}</span>
          <button
            onClick={onSair}
            className="rounded-lg p-1.5 text-muted hover:bg-line/60 hover:text-danger"
            title="Sair"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </motion.aside>
  )
}

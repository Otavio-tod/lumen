import { Suspense, useState } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { PanelLeftOpen } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { Confirmar } from './Modal'
import { SkeletonPagina } from './Skeleton'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { BuscaProvider } from '../context/BuscaContext'
import { PomodoroProvider } from '../context/PomodoroContext'
import { NotificacoesProvider } from '../context/NotificacoesContext'
import { MiniPomodoro } from './MiniPomodoro'
import { ler, salvar } from '../lib/armazenamento'

export default function Layout() {
  const location = useLocation()
  // Só anima quando muda de SEÇÃO (/notas/a -> /notas/b não pisca a tela)
  const secao = '/' + location.pathname.split('/')[1]
  const pagina = useOutlet()
  const { sair } = useAuth()
  const avisar = useToast()
  const [aberta, setAberta] = useState(() => ler('lumen-sidebar', 'sim') === 'sim')
  const [confirmarSaida, setConfirmarSaida] = useState(false)

  function mudarSidebar(valor) {
    setAberta(valor)
    salvar('lumen-sidebar', valor ? 'sim' : 'nao')
  }

  async function confirmarSair() {
    setConfirmarSaida(false)
    await sair()
    avisar('Você saiu da conta', 'info')
  }

  return (
    <PomodoroProvider>
      <BuscaProvider>
        <NotificacoesProvider>
        <div className="min-h-dvh">
          <Sidebar aberta={aberta} onFechar={() => mudarSidebar(false)} onSair={() => setConfirmarSaida(true)} />

          <AnimatePresence>
            {!aberta && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => mudarSidebar(true)}
                className="vidro sombra fixed left-4 top-4 z-30 hidden rounded-xl border border-line p-2 text-muted hover:text-fg md:block"
                title="Mostrar barra lateral"
              >
                <PanelLeftOpen size={18} />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Única coisa que não é transform/opacity: o recuo do conteúdo (1 elemento só, barato) */}
          <main
            className={`px-4 pb-28 pt-6 transition-[padding] duration-300 ease-out sm:px-6 md:pb-10 md:pt-8 ${
              aberta ? 'md:pl-[284px]' : 'md:pl-20'
            }`}
          >
            <div className="relative mx-auto max-w-6xl">
              {/* Suspense por fora: a página atual continua na tela enquanto a próxima baixa */}
              <Suspense fallback={<SkeletonPagina />}>
                {/* popLayout: a antiga se dissolve enquanto a nova já aparece (sem tela vazia) */}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={secao}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } }}
                    exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeOut' } }}
                  >
                    {pagina}
                  </motion.div>
                </AnimatePresence>
              </Suspense>
            </div>
          </main>

          <MiniPomodoro celular />
          <BottomNav onSair={() => setConfirmarSaida(true)} />

          <Confirmar
            aberto={confirmarSaida}
            titulo="Sair da conta?"
            texto="Suas notas ficam salvas. É só entrar de novo depois."
            botao="Sair"
            perigo
            onConfirmar={confirmarSair}
            onFechar={() => setConfirmarSaida(false)}
          />
        </div>
        </NotificacoesProvider>
      </BuscaProvider>
    </PomodoroProvider>
  )
}

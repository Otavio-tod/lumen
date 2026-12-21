import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { supabaseConfigurado } from './lib/supabase'
import { usePreferencias } from './lib/preferencias'
import ConfigFaltando from './pages/ConfigFaltando'

// lazy = cada página só é baixada quando você abre ela (primeiro carregamento mais rápido)
const Layout = lazy(() => import('./components/Layout'))
const Login = lazy(() => import('./pages/Login'))
const Hoje = lazy(() => import('./pages/Hoje'))
const Notificacoes = lazy(() => import('./pages/Notificacoes'))
const Materias = lazy(() => import('./pages/Materias'))
const Notas = lazy(() => import('./pages/Notas'))
const Tarefas = lazy(() => import('./pages/Tarefas'))
const Calendario = lazy(() => import('./pages/Calendario'))
const Flashcards = lazy(() => import('./pages/Flashcards'))
const Foco = lazy(() => import('./pages/Foco'))
const Arquivos = lazy(() => import('./pages/Arquivos'))
const Configuracoes = lazy(() => import('./pages/Configuracoes'))
const Baixar = lazy(() => import('./pages/Baixar'))

function TelaCarregando() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <img src="/icone.svg" alt="Carregando" className="h-12 w-12 animate-pulse" />
    </div>
  )
}

function Rotas() {
  const { session, carregando } = useAuth()
  if (carregando) return <TelaCarregando />

  return (
    <Suspense fallback={<TelaCarregando />}>
      {!session ? (
        <Login />
      ) : (
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Hoje />} />
            <Route path="notificacoes" element={<Notificacoes />} />
            <Route path="materias" element={<Materias />} />
            <Route path="notas/:id?" element={<Notas />} />
            <Route path="tarefas" element={<Tarefas />} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="flashcards" element={<Flashcards />} />
            <Route path="foco" element={<Foco />} />
            <Route path="arquivos" element={<Arquivos />} />
            <Route path="configuracoes" element={<Configuracoes />} />
            <Route path="baixar" element={<Baixar />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </Suspense>
  )
}

export default function App() {
  const { calmo } = usePreferencias()
  return (
    // reducedMotion="user": se o sistema pedir menos movimento, as animações desligam
    <MotionConfig reducedMotion={calmo ? 'always' : 'user'}>
      <ThemeProvider>
        {!supabaseConfigurado ? (
          <ConfigFaltando />
        ) : (
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <Rotas />
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        )}
      </ThemeProvider>
    </MotionConfig>
  )
}

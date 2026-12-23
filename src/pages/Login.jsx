import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useToast } from '../context/ToastContext'

// Traduz os erros do Supabase (vêm em inglês)
function traduzirErro(mensagem = '') {
  if (mensagem.includes('Invalid login credentials')) return 'Email ou senha errados.'
  if (mensagem.includes('already registered')) return 'Esse email já tem conta. Tente entrar.'
  if (mensagem.includes('at least 6')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (mensagem.includes('Email not confirmed')) return 'Confirme seu email antes (veja sua caixa de entrada).'
  if (mensagem.includes('valid email') || mensagem.includes('invalid format')) return 'Esse email não parece válido.'
  if (mensagem.includes('rate limit')) return 'Muitas tentativas. Espere um pouco e tente de novo.'
  if (mensagem.includes('fetch')) return 'Sem conexão com o servidor. Confira sua internet e o .env.'
  return 'Algo deu errado: ' + mensagem
}

export default function Login() {
  const avisar = useToast()
  const [modo, setModo] = useState('entrar') // 'entrar' | 'criar'
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar(e) {
    e.preventDefault() // impede a página de recarregar
    setErro('')
    setEnviando(true)

    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
      if (error) setErro(traduzirErro(error.message))
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { data: { nome: nome.trim() } },
      })
      if (error) setErro(traduzirErro(error.message))
      else if (!data.session) avisar('Conta criada! Confirme pelo link no seu email.', 'sucesso')
      else avisar('Conta criada. Bem-vindo!', 'sucesso')
    }
    setEnviando(false)
  }

  const campo =
    'w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-[15px] outline-none transition-shadow focus:border-primary focus:ring-4 focus:ring-primary/15'

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden p-4">
      {/* Manchas de cor no fundo (paradas = não pesam) */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="vidro sombra relative w-full max-w-sm rounded-3xl border border-line p-6"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/icone.svg" alt="" className="mb-3 h-14 w-14" />
          <h1 className="text-xl font-semibold">Lumen</h1>
          <p className="mt-1 text-sm text-muted">Suas notas e estudos num lugar só</p>
        </div>

        {/* Botão segmentado Entrar / Criar conta */}
        <div className="mb-5 flex rounded-xl bg-line/60 p-1">
          {[
            ['entrar', 'Entrar'],
            ['criar', 'Criar conta'],
          ].map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              onClick={() => {
                setModo(valor)
                setErro('')
              }}
              className="relative flex-1 rounded-lg py-1.5 text-sm font-medium"
            >
              {modo === valor && (
                <motion.span
                  layoutId="login-modo"
                  className="sombra absolute inset-0 rounded-lg bg-card"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative">{texto}</span>
            </button>
          ))}
        </div>

        <form onSubmit={enviar} className="space-y-3">
          <AnimatePresence initial={false}>
            {modo === 'criar' && (
              <motion.input
                key="nome"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={campo}
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                autoComplete="given-name"
              />
            )}
          </AnimatePresence>

          <input
            className={campo}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <div className="relative">
            <input
              className={campo + ' pr-11 max-md:pr-12'}
              type={verSenha ? 'text' : 'password'}
              placeholder="Senha (mínimo 6)"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={6}
              autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            />
            <button
              type="button"
              onClick={() => setVerSenha(!verSenha)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:text-fg max-md:flex max-md:size-10 max-md:items-center max-md:justify-center max-md:p-0"
              title={verSenha ? 'Esconder senha' : 'Mostrar senha'}
            >
              {verSenha ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <AnimatePresence>
            {erro && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"
                role="alert"
              >
                {erro}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            whileTap={{ scale: 0.98 }}
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-[15px] font-medium text-on-primary transition-opacity disabled:opacity-60"
          >
            {enviando && <Loader2 size={17} className="animate-spin" />}
            {modo === 'entrar' ? 'Entrar' : 'Criar conta'}
          </motion.button>
        </form>
      </motion.div>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Download } from 'lucide-react'
import { Bloco } from '../components/Bloco'
import { Avatar } from '../components/Avatar'
import { removerFoto, trocarFoto } from '../lib/perfil'
import { SeletorTema } from '../components/SeletorTema'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { supabase } from '../lib/supabase'
import { ler, salvar } from '../lib/armazenamento'
import { mudarPreferencia, usePreferencias } from '../lib/preferencias'

const CORES = [
  ['violeta', 'Violeta', '#5B3FD6'],
  ['azul', 'Azul', '#1D5FD1'],
  ['verde', 'Verde', '#0B6E67'],
  ['rosa', 'Rosa', '#B5306B'],
]

const campo = 'w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-primary'
const botao = 'rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-50'

export default function Configuracoes() {
  const { user } = useAuth()
  const avisar = useToast()
  const pref = usePreferencias()
  const [nome, setNome] = useState(user?.user_metadata?.nome || '')
  const [meta, setMeta] = useState(() => ler('lumen:meta-semanal', '5'))
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [bio, setBio] = useState(user?.user_metadata?.bio || '')
  const [mandandoFoto, setMandandoFoto] = useState(false)

  async function mexerNaFoto(acao, ok) {
    setMandandoFoto(true)
    try {
      await acao()
      avisar(ok, 'sucesso')
    } catch {
      avisar('Não deu certo. Tente uma foto JPG ou PNG.', 'erro')
    }
    setMandandoFoto(false)
  }

  function escolherFoto(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher a mesma foto de novo
    if (arquivo) mexerNaFoto(() => trocarFoto(arquivo, user), 'Foto atualizada')
  }

  async function salvarNome(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ data: { nome: nome.trim(), bio: bio.trim() } })
    avisar(error ? 'Não consegui salvar o perfil' : 'Perfil salvo', error ? 'erro' : 'sucesso')
  }

  // Pede a senha atual antes: quem pegar o aparelho aberto não consegue trocar a senha
  async function trocarSenha(e) {
    e.preventDefault()
    setEnviando(true)
    const { error: errada } = await supabase.auth.signInWithPassword({ email: user.email, password: atual })
    if (errada) avisar('A senha atual não confere', 'erro')
    else {
      const { error } = await supabase.auth.updateUser({ password: nova })
      if (error) avisar('Não consegui trocar a senha. Use uma senha diferente e mais forte.', 'erro')
      else {
        avisar('Senha trocada', 'sucesso')
        setAtual('')
        setNova('')
      }
    }
    setEnviando(false)
  }

  function mudarMeta(e) {
    setMeta(e.target.value)
    salvar('lumen:meta-semanal', e.target.value)
    window.dispatchEvent(new Event('lumen:meta'))
  }

  async function limparOffline() {
    try {
      await window.caches?.delete('lumen-api')
      avisar('Cópia offline apagada', 'sucesso')
    } catch {
      avisar('Não consegui apagar', 'erro')
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Configurações</h1>

      <Bloco titulo="Aparência" texto="Vale só para este aparelho.">
        <SeletorTema id="config" />
        <p className="mb-2 mt-4 text-sm">Cor principal</p>
        <div className="flex flex-wrap gap-2">
          {CORES.map(([valor, rotulo, hex]) => (
            <button
              key={valor}
              onClick={() => mudarPreferencia('cor', valor)}
              aria-pressed={pref.cor === valor}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${pref.cor === valor ? 'border-primary font-semibold' : 'border-line'}`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-white" style={{ backgroundColor: hex }}>
                {pref.cor === valor && <Check size={12} />}
              </span>
              {rotulo}
            </button>
          ))}
        </div>
        <Chave rotulo="Menos animações" ligada={pref.calmo} mudar={(v) => mudarPreferencia('calmo', v)} />
        <Chave rotulo="Mostrar o Lume (vaga-lume)" ligada={pref.lume} mudar={(v) => mudarPreferencia('lume', v)} />
      </Bloco>

      <Bloco titulo="Estudo">
        <label className="flex items-center justify-between text-sm">
          Meta semanal
          <select value={meta} onChange={mudarMeta} className="rounded-lg border border-line bg-bg px-2 py-1">
            {[2, 3, 5, 7, 10, 15, 20].map((h) => <option key={h} value={String(h)}>{h}h</option>)}
          </select>
        </label>
      </Bloco>

      <Bloco titulo="Seu perfil" texto="Por enquanto, só você vê.">
        <div className="flex items-center gap-4">
          <Avatar user={user} className="h-20 w-20 text-2xl" />
          <div className="flex flex-wrap gap-2">
            <label className={`${botao} cursor-pointer ${mandandoFoto ? 'pointer-events-none opacity-50' : ''}`}>
              {mandandoFoto ? 'Enviando…' : 'Escolher foto'}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={escolherFoto} disabled={mandandoFoto} className="sr-only" />
            </label>
            {user?.user_metadata?.foto && (
              <button onClick={() => mexerNaFoto(() => removerFoto(user), 'Foto removida')} disabled={mandandoFoto} className="rounded-xl border border-line px-4 py-2 text-sm">
                Remover
              </button>
            )}
          </div>
        </div>
        <form onSubmit={salvarNome} className="mt-4 space-y-2">
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} required aria-label="Seu nome" placeholder="Seu nome" className={campo} />
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={3} aria-label="Sua bio" placeholder="Bio: conte um pouco sobre você" className={campo} />
          <div className="flex items-center justify-between">
            <span className="text-xs tabular-nums text-muted">{bio.length}/160</span>
            <button className={botao}>Salvar perfil</button>
          </div>
        </form>
      </Bloco>

      <Bloco titulo="Sua conta" texto={user?.email}>
        <form onSubmit={trocarSenha} className="space-y-2">
          <input type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} required placeholder="Senha atual" aria-label="Senha atual" className={campo} />
          <input type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} required minLength={8} placeholder="Nova senha (8 ou mais)" aria-label="Nova senha" className={campo} />
          <button className={botao} disabled={enviando}>Trocar senha</button>
        </form>
      </Bloco>

      <Bloco titulo="App e dados">
        <div className="flex flex-wrap gap-2">
          <Link to="/baixar" className={`${botao} flex items-center gap-2`}><Download size={15} /> Baixar app</Link>
          <button onClick={limparOffline} className="rounded-xl border border-line px-4 py-2 text-sm">Apagar cópia offline</button>
        </div>
      </Bloco>
    </div>
  )
}

// Interruptor de liga/desliga
function Chave({ rotulo, ligada, mudar }) {
  return (
    <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm">
      {rotulo}
      <input type="checkbox" checked={ligada} onChange={(e) => mudar(e.target.checked)} className="h-5 w-5 accent-primary" />
    </label>
  )
}

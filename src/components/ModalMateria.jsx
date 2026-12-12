import { useState } from 'react'
import { motion } from 'motion/react'
import { Modal } from './Modal'
import { CORES_MATERIA, EMOJIS_MATERIA } from '../lib/formato'

// Formulário de criar/editar matéria. "materia" vazio = criando uma nova
export function ModalMateria({ aberto, materia, onSalvar, onFechar }) {
  return (
    <Modal aberto={aberto} onFechar={onFechar}>
      {/* key: quando abre outra matéria, o formulário recomeça com os dados dela */}
      {aberto && <Formulario key={materia?.id || 'nova'} materia={materia} onSalvar={onSalvar} onFechar={onFechar} />}
    </Modal>
  )
}

function Formulario({ materia, onSalvar, onFechar }) {
  const [nome, setNome] = useState(materia?.nome || '')
  const [emoji, setEmoji] = useState(materia?.emoji || '📘')
  const [cor, setCor] = useState(materia?.cor || CORES_MATERIA[0])

  function enviar(e) {
    e.preventDefault()
    if (!nome.trim()) return
    onSalvar({ nome: nome.trim(), emoji, cor })
  }

  return (
    <form onSubmit={enviar}>
      <h2 className="text-base font-semibold">{materia ? 'Editar matéria' : 'Nova matéria'}</h2>

      <div className="mt-4 flex items-center gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl"
          style={{ backgroundColor: cor + '55' }}
        >
          {emoji}
        </div>
        <input
          autoFocus
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex: Banco de Dados"
          maxLength={60}
          className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
      </div>

      <p className="mb-2 mt-4 text-xs font-medium text-muted">Cor</p>
      <div className="flex gap-2.5">
        {CORES_MATERIA.map((c) => (
          <motion.button
            type="button"
            key={c}
            whileTap={{ scale: 0.85 }}
            onClick={() => setCor(c)}
            className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-card ${cor === c ? 'ring-2 ring-fg' : ''}`}
            style={{ backgroundColor: c }}
            aria-label={'Cor ' + c}
          />
        ))}
      </div>

      <p className="mb-2 mt-4 text-xs font-medium text-muted">Emoji</p>
      <div className="grid grid-cols-8 gap-1">
        {EMOJIS_MATERIA.map((e) => (
          <button
            type="button"
            key={e}
            onClick={() => setEmoji(e)}
            className={`rounded-lg py-1.5 text-lg ${emoji === e ? 'bg-primary/15' : 'hover:bg-line/60'}`}
          >
            {e}
          </button>
        ))}
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onFechar} className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-line/60">
          Cancelar
        </button>
        <button
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-50"
          disabled={!nome.trim()}
        >
          Salvar
        </button>
      </div>
    </form>
  )
}

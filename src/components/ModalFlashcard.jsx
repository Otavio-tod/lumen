import { useState } from 'react'
import { Modal } from './Modal'
import { classeCampo, Rotulo, SeletorMateria, RodapeModal } from './Formulario'

export function ModalFlashcard({ card, materias, onSalvar, onExcluir, onFechar }) {
  return (
    <Modal aberto={card !== null} onFechar={onFechar}>
      {card && (
        <Form
          key={card.id || 'novo'}
          c={card}
          materias={materias}
          onSalvar={onSalvar}
          onExcluir={onExcluir}
          onFechar={onFechar}
        />
      )}
    </Modal>
  )
}

function Form({ c, materias, onSalvar, onExcluir, onFechar }) {
  const [frente, setFrente] = useState(c.frente || '')
  const [verso, setVerso] = useState(c.verso || '')
  const [materia, setMateria] = useState(c.materia_id || null)
  const [confirmando, setConfirmando] = useState(false)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (frente.trim() && verso.trim()) onSalvar({ frente: frente.trim(), verso: verso.trim(), materia_id: materia })
      }}
    >
      <h2 className="text-base font-semibold">{c.id ? 'Editar cartão' : 'Novo cartão'}</h2>
      <Rotulo>Frente (pergunta)</Rotulo>
      <textarea
        autoFocus={!c.frente}
        value={frente}
        onChange={(e) => setFrente(e.target.value)}
        rows={3}
        placeholder="Ex: O que o operador & faz em C?"
        className={classeCampo + ' resize-none'}
      />
      <Rotulo>Verso (resposta)</Rotulo>
      <textarea
        autoFocus={Boolean(c.frente)}
        value={verso}
        onChange={(e) => setVerso(e.target.value)}
        rows={3}
        placeholder="Ex: Pega o endereço de memória da variável"
        className={classeCampo + ' resize-none'}
      />
      <Rotulo>Matéria</Rotulo>
      <SeletorMateria materias={materias} valor={materia} onMudar={setMateria} />
      <RodapeModal
        podeExcluir={Boolean(c.id)}
        confirmandoExclusao={confirmando}
        onExcluir={() => (confirmando ? onExcluir(c) : setConfirmando(true))}
        onCancelar={onFechar}
        podeSalvar={Boolean(frente.trim() && verso.trim())}
      />
    </form>
  )
}

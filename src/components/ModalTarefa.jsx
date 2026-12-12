import { useState } from 'react'
import { Modal } from './Modal'
import { classeCampo, Rotulo, Segmentado, SeletorMateria, RodapeModal } from './Formulario'

export function ModalTarefa({ tarefa, materias, onSalvar, onExcluir, onFechar }) {
  return (
    <Modal aberto={tarefa !== null} onFechar={onFechar}>
      {tarefa && (
        <Form
          key={tarefa.id || 'nova'}
          t={tarefa}
          materias={materias}
          onSalvar={onSalvar}
          onExcluir={onExcluir}
          onFechar={onFechar}
        />
      )}
    </Modal>
  )
}

function Form({ t, materias, onSalvar, onExcluir, onFechar }) {
  const [d, setD] = useState({
    titulo: t.titulo || '',
    descricao: t.descricao || '',
    status: t.status || 'a_fazer',
    prioridade: t.prioridade || 'media',
    prazo: t.prazo || '',
    materia_id: t.materia_id || null,
  })
  const [confirmando, setConfirmando] = useState(false)
  const mudar = (campo) => (v) => setD((x) => ({ ...x, [campo]: v }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (d.titulo.trim()) onSalvar({ ...d, titulo: d.titulo.trim(), prazo: d.prazo || null })
      }}
    >
      <h2 className="text-base font-semibold">{t.id ? 'Editar tarefa' : 'Nova tarefa'}</h2>
      <input
        autoFocus
        value={d.titulo}
        onChange={(e) => mudar('titulo')(e.target.value)}
        placeholder="O que precisa fazer?"
        maxLength={200}
        className={classeCampo + ' mt-4'}
      />
      <textarea
        value={d.descricao}
        onChange={(e) => mudar('descricao')(e.target.value)}
        placeholder="Detalhes (opcional)"
        rows={2}
        className={classeCampo + ' mt-2 resize-none'}
      />

      <Rotulo>Situação</Rotulo>
      <Segmentado
        id="t-status"
        valor={d.status}
        onMudar={mudar('status')}
        opcoes={[
          ['a_fazer', 'A fazer'],
          ['fazendo', 'Fazendo'],
          ['feito', 'Feito'],
        ]}
      />
      <Rotulo>Prioridade</Rotulo>
      <Segmentado
        id="t-prio"
        valor={d.prioridade}
        onMudar={mudar('prioridade')}
        opcoes={[
          ['baixa', 'Baixa'],
          ['media', 'Média'],
          ['alta', 'Alta'],
        ]}
      />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Rotulo>Prazo</Rotulo>
          <input type="date" value={d.prazo} onChange={(e) => mudar('prazo')(e.target.value)} className={classeCampo} />
        </div>
        <div>
          <Rotulo>Matéria</Rotulo>
          <SeletorMateria materias={materias} valor={d.materia_id} onMudar={mudar('materia_id')} />
        </div>
      </div>

      <RodapeModal
        podeExcluir={Boolean(t.id)}
        confirmandoExclusao={confirmando}
        onExcluir={() => (confirmando ? onExcluir(t) : setConfirmando(true))}
        onCancelar={onFechar}
        podeSalvar={Boolean(d.titulo.trim())}
      />
    </form>
  )
}

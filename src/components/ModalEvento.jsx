import { useState } from 'react'
import { Modal } from './Modal'
import { classeCampo, Rotulo, SeletorMateria, RodapeModal } from './Formulario'
import { TIPOS_EVENTO, chaveDia } from '../lib/formato'

const hora = (iso) => (iso ? new Date(iso).toTimeString().slice(0, 5) : '')

export function ModalEvento({ evento, materias, onSalvar, onExcluir, onFechar }) {
  return (
    <Modal aberto={evento !== null} onFechar={onFechar}>
      {evento && (
        <Form
          key={evento.id || 'novo'}
          ev={evento}
          materias={materias}
          onSalvar={onSalvar}
          onExcluir={onExcluir}
          onFechar={onFechar}
        />
      )}
    </Modal>
  )
}

function Form({ ev, materias, onSalvar, onExcluir, onFechar }) {
  const [d, setD] = useState({
    titulo: ev.titulo || '',
    tipo: ev.tipo || 'prova',
    data: ev.inicio ? chaveDia(ev.inicio) : ev.data,
    diaInteiro: ev.dia_inteiro ?? true,
    horaInicio: ev.dia_inteiro === false ? hora(ev.inicio) : '19:00',
    horaFim: ev.dia_inteiro === false ? hora(ev.fim) : '',
    materia_id: ev.materia_id || null,
    descricao: ev.descricao || '',
  })
  const [confirmando, setConfirmando] = useState(false)
  const mudar = (campo) => (v) => setD((x) => ({ ...x, [campo]: v }))

  function enviar(e) {
    e.preventDefault()
    if (!d.titulo.trim() || !d.data) return
    // Dia inteiro = guarda ao meio-dia (assim o fuso horário nunca joga pro dia errado)
    const inicio = new Date(`${d.data}T${d.diaInteiro ? '12:00' : d.horaInicio}`).toISOString()
    const fim = !d.diaInteiro && d.horaFim ? new Date(`${d.data}T${d.horaFim}`).toISOString() : null
    onSalvar({
      titulo: d.titulo.trim(),
      tipo: d.tipo,
      inicio,
      fim,
      dia_inteiro: d.diaInteiro,
      materia_id: d.materia_id,
      descricao: d.descricao || null,
    })
  }

  return (
    <form onSubmit={enviar}>
      <h2 className="text-base font-semibold">{ev.id ? 'Editar evento' : 'Novo evento'}</h2>
      <input
        autoFocus
        value={d.titulo}
        onChange={(e) => mudar('titulo')(e.target.value)}
        placeholder="Ex: Prova de Lógica"
        maxLength={150}
        className={classeCampo + ' mt-4'}
      />

      <Rotulo>Tipo</Rotulo>
      <div className="grid grid-cols-5 gap-1.5">
        {Object.entries(TIPOS_EVENTO).map(([v, t]) => (
          <button
            key={v}
            type="button"
            onClick={() => mudar('tipo')(v)}
            className={`flex flex-col items-center gap-0.5 rounded-xl border py-1.5 text-[11px] font-medium ${d.tipo === v ? 'border-primary bg-primary/10 text-primary' : 'border-line'}`}
          >
            <span className="text-base">{t.emoji}</span>
            {t.nome}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Rotulo>Data</Rotulo>
          <input
            type="date"
            required
            value={d.data}
            onChange={(e) => mudar('data')(e.target.value)}
            className={classeCampo}
          />
        </div>
        <div>
          <Rotulo>Matéria</Rotulo>
          <SeletorMateria materias={materias} valor={d.materia_id} onMudar={mudar('materia_id')} />
        </div>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={d.diaInteiro}
          onChange={(e) => mudar('diaInteiro')(e.target.checked)}
          className="h-4 w-4 accent-[var(--primary)]"
        />
        Dia inteiro
      </label>
      {!d.diaInteiro && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="time"
            required
            value={d.horaInicio}
            onChange={(e) => mudar('horaInicio')(e.target.value)}
            className={classeCampo}
            aria-label="Começa"
          />
          <input
            type="time"
            value={d.horaFim}
            onChange={(e) => mudar('horaFim')(e.target.value)}
            className={classeCampo}
            aria-label="Termina"
          />
        </div>
      )}

      <textarea
        value={d.descricao}
        onChange={(e) => mudar('descricao')(e.target.value)}
        placeholder="Anotações (opcional)"
        rows={2}
        className={classeCampo + ' mt-3 resize-none'}
      />

      <RodapeModal
        podeExcluir={Boolean(ev.id)}
        confirmandoExclusao={confirmando}
        onExcluir={() => (confirmando ? onExcluir(ev) : setConfirmando(true))}
        onCancelar={onFechar}
        podeSalvar={Boolean(d.titulo.trim() && d.data)}
      />
    </form>
  )
}

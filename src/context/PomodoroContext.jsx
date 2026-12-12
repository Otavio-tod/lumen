import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useToast } from './ToastContext'
import { registrarSessao } from '../lib/dados'
import { ler, salvar } from '../lib/armazenamento'

const PomodoroContext = createContext(null)
const MIN = 60000

const PADRAO = {
  fase: 'foco',
  rodando: false,
  fimEm: null,
  restanteMs: 25 * MIN,
  focoMin: 25,
  pausaMin: 5,
  materia_id: null,
  inicioFoco: null,
  ciclos: 0,
}

function carregar() {
  try {
    return { ...PADRAO, ...JSON.parse(ler('lumen-pomodoro', '{}')) }
  } catch {
    return PADRAO
  }
}

// 3 bipes curtos (gerados pelo navegador, sem baixar arquivo de som)
function bipar(audio) {
  if (!audio) return
  try {
    ;[0, 0.25, 0.5].forEach((atraso) => {
      const osc = audio.createOscillator()
      const vol = audio.createGain()
      osc.frequency.value = 880
      vol.gain.setValueAtTime(0.15, audio.currentTime + atraso)
      vol.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + atraso + 0.18)
      osc.connect(vol).connect(audio.destination)
      osc.start(audio.currentTime + atraso)
      osc.stop(audio.currentTime + atraso + 0.2)
    })
  } catch {
    // sem som, sem problema
  }
}

export function PomodoroProvider({ children }) {
  const avisar = useToast()
  const [p, setP] = useState(carregar)
  const [agora, setAgora] = useState(() => Date.now())
  const audio = useRef(null)
  const fimTratado = useRef(null)

  // Guarda no navegador: recarregar a página não perde o timer
  useEffect(() => salvar('lumen-pomodoro', JSON.stringify(p)), [p])

  // Relógio: só "bate" enquanto está rodando
  useEffect(() => {
    if (!p.rodando) return
    const id = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(id)
  }, [p.rodando])

  const restanteMs = p.rodando ? Math.max(0, p.fimEm - agora) : p.restanteMs
  const totalMs = (p.fase === 'foco' ? p.focoMin : p.pausaMin) * MIN

  const guardarSessao = useCallback(
    (minutos, inicio, materia_id) => {
      if (minutos < 1) return
      registrarSessao({
        materia_id,
        inicio: new Date(inicio || Date.now() - minutos * MIN).toISOString(),
        duracao_min: minutos,
      })
        .then(() => window.dispatchEvent(new Event('lumen:sessao')))
        .catch(() => avisar('Não consegui salvar o tempo de estudo', 'erro'))
    },
    [avisar],
  )

  // Acabou o tempo da fase
  useEffect(() => {
    if (!p.rodando || agora < p.fimEm || fimTratado.current === p.fimEm) return
    fimTratado.current = p.fimEm
    bipar(audio.current)
    if (p.fase === 'foco') {
      guardarSessao(p.focoMin, p.inicioFoco, p.materia_id)
      avisar('Foco concluído! Hora da pausa ☕', 'sucesso')
      setP((x) => ({
        ...x,
        fase: 'pausa',
        rodando: true,
        fimEm: Date.now() + x.pausaMin * MIN,
        inicioFoco: null,
        ciclos: x.ciclos + 1,
      }))
    } else {
      avisar('Pausa acabou. Bora focar! 🎯', 'info')
      setP((x) => ({ ...x, fase: 'foco', rodando: false, fimEm: null, restanteMs: x.focoMin * MIN }))
    }
  }, [agora, p, avisar, guardarSessao])

  // Mostra o tempo no título da aba
  useEffect(() => {
    if (!p.rodando) {
      document.title = 'Lumen'
      return
    }
    const s = Math.ceil(restanteMs / 1000)
    document.title = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} · ${p.fase === 'foco' ? 'Foco' : 'Pausa'}`
  }, [restanteMs, p.rodando, p.fase])

  const acoes = {
    iniciar() {
      audio.current ||= new (window.AudioContext || window.webkitAudioContext)()
      const agoraMs = Date.now()
      setAgora(agoraMs)
      setP((x) => ({
        ...x,
        rodando: true,
        fimEm: agoraMs + x.restanteMs,
        inicioFoco: x.fase === 'foco' && !x.inicioFoco ? agoraMs - (x.focoMin * MIN - x.restanteMs) : x.inicioFoco,
      }))
    },
    pausar() {
      setP((x) => ({ ...x, rodando: false, restanteMs: Math.max(0, x.fimEm - Date.now()) }))
    },
    // Para o foco antes do fim, mas salva os minutos que já estudou
    encerrar() {
      if (p.fase === 'foco') {
        const feitos = Math.floor((totalMs - restanteMs) / MIN)
        guardarSessao(feitos, p.inicioFoco, p.materia_id)
        if (feitos >= 1) avisar(`${feitos} min salvos`, 'sucesso')
      }
      setP((x) => ({ ...x, fase: 'foco', rodando: false, fimEm: null, restanteMs: x.focoMin * MIN, inicioFoco: null }))
    },
    configurar(focoMin, pausaMin) {
      setP((x) => ({
        ...x,
        focoMin,
        pausaMin,
        restanteMs: x.rodando ? x.restanteMs : (x.fase === 'foco' ? focoMin : pausaMin) * MIN,
      }))
    },
    escolherMateria(materia_id) {
      setP((x) => ({ ...x, materia_id }))
    },
  }

  return <PomodoroContext.Provider value={{ ...p, restanteMs, totalMs, ...acoes }}>{children}</PomodoroContext.Provider>
}

export const usePomodoro = () => useContext(PomodoroContext)

export function formatarRelogio(ms) {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

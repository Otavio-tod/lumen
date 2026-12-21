import { Download, Monitor, Smartphone } from 'lucide-react'
import { Bloco } from '../components/Bloco'
import { instalar, useInstalacao } from '../lib/instalar'

const PASSOS = [
  { titulo: 'Android', Icone: Smartphone, passos: ['Abra o site no Chrome', 'Toque nos três pontinhos do navegador', 'Toque em "Instalar app"'] },
  { titulo: 'iPhone', Icone: Smartphone, passos: ['Abra o site no Safari', 'Toque em Compartilhar', 'Toque em "Adicionar à Tela de Início"'] },
  { titulo: 'Computador', Icone: Monitor, passos: ['Abra o site no Chrome ou Edge', 'Clique no ícone de instalar, na barra de endereço', 'Confirme em "Instalar"'] },
]

export default function Baixar() {
  const estado = useInstalacao()

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Baixar app</h1>
      <Bloco titulo="Instalar neste aparelho" texto="O Lumen ganha ícone próprio e abre em janela separada, sem precisar de loja.">
        {estado === 'instalado' ? (
          <p className="text-sm font-medium text-success">Você já está com o app instalado.</p>
        ) : estado === 'pronto' ? (
          <button onClick={instalar} className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary">
            <Download size={17} /> Instalar o Lumen
          </button>
        ) : (
          <p className="text-sm text-muted">Este navegador não liberou o botão. Use o passo a passo abaixo.</p>
        )}
      </Bloco>
      {PASSOS.map(({ titulo, Icone, passos }) => (
        <Bloco key={titulo} titulo={titulo}>
          <div className="flex gap-3">
            <Icone size={22} className="shrink-0 text-primary" />
            <ol className="list-decimal space-y-1 pl-4 text-sm">
              {passos.map((p) => <li key={p}>{p}</li>)}
            </ol>
          </div>
        </Bloco>
      ))}
    </div>
  )
}

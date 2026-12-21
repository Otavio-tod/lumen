// Cartão simples usado nas telas de Configurações e Baixar app
export function Bloco({ titulo, texto, children }) {
  return (
    <section className="sombra rounded-2xl border border-line bg-card p-5">
      <h2 className="font-medium">{titulo}</h2>
      {texto && <p className="mt-1 text-sm text-muted">{texto}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

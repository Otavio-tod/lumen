// Aparece quando o arquivo .env não foi preenchido
export default function ConfigFaltando() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="sombra w-full max-w-md rounded-3xl border border-line bg-card p-6">
        <img src="/icone.svg" alt="" className="mb-3 h-12 w-12" />
        <h1 className="text-lg font-semibold">Falta ligar o Supabase</h1>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>
            Abra o arquivo <code className="text-fg">.env</code> na pasta do projeto.
          </li>
          <li>Cole a URL e a chave do seu projeto Supabase.</li>
          <li>
            Salve, feche a janela preta e abra o <code className="text-fg">INICIAR.bat</code> de novo.
          </li>
        </ol>
      </div>
    </div>
  )
}

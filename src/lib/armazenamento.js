// localStorage pode falhar (aba anônima, bloqueio). Por isso tudo passa por try/catch.
export function ler(chave, padrao) {
  try {
    const valor = localStorage.getItem(chave)
    return valor === null ? padrao : valor
  } catch {
    return padrao
  }
}

export function salvar(chave, valor) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // sem problema: só não lembra a escolha
  }
}

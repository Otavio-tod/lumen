import { useCallback, useState } from 'react'

// Guarda na memória o último resultado de cada busca.
// Ao voltar numa aba, ela já abre com os dados e atualiza por trás, sem skeleton.
const memoria = new Map()
let versao = 0

export function useGuardado(chave, inicial) {
  const [primeiro] = useState(inicial)
  const [valor, setValor] = useState(() => (memoria.has(chave) ? memoria.get(chave) : inicial))

  // Usa igual ao setState, mas também anota na memória (mesmo se a tela já fechou)
  const guardar = useCallback(
    (novo) => {
      const atual = memoria.has(chave) ? memoria.get(chave) : primeiro
      const proximo = typeof novo === 'function' ? novo(atual) : novo
      memoria.set(chave, proximo)
      setValor(proximo)
    },
    [chave, primeiro],
  )

  return [valor, guardar]
}

// Busca um dado antes da aba ser aberta. Se falhar, a própria aba tenta de novo.
export function precarregar(chave, buscar) {
  const dono = versao
  buscar()
    .then((dados) => {
      // ignora se a conta saiu no meio do caminho ou se a aba já guardou algo mais novo
      if (dono === versao && !memoria.has(chave)) memoria.set(chave, dados)
    })
    .catch(() => {})
}

export function limparMemoria() {
  versao++
  memoria.clear()
}

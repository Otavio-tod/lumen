import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Guarda o endereço local de cada foto já baixada, para não baixar de novo
const baixadas = new Map()

export function useFoto(caminho) {
  const [url, setUrl] = useState(() => baixadas.get(caminho) || null)

  useEffect(() => {
    let ativo = true
    setUrl(baixadas.get(caminho) || null)
    if (caminho && !baixadas.has(caminho)) {
      supabase.storage
        .from('arquivos')
        .download(caminho)
        .then(({ data }) => {
          if (!data) return
          baixadas.set(caminho, URL.createObjectURL(data))
          if (ativo) setUrl(baixadas.get(caminho))
        })
        .catch(() => {})
    }
    return () => {
      ativo = false
    }
  }, [caminho])

  return url
}

// Recorta um quadrado do meio e reduz para 256px.
// Desenhar de novo também apaga dados escondidos na foto, como o local onde foi tirada.
async function encolher(arquivo) {
  const img = await createImageBitmap(arquivo)
  const lado = Math.min(img.width, img.height)
  const tela = document.createElement('canvas')
  tela.width = tela.height = 256
  tela.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 256, 256)
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error('foto'))), 'image/jpeg', 0.85))
}

// Envia a foto para a pasta privada da pessoa e anota o caminho na conta
export async function trocarFoto(arquivo, user) {
  const pequena = await encolher(arquivo)
  const caminho = `${user.id}/perfil/${crypto.randomUUID()}.jpg`
  const pasta = supabase.storage.from('arquivos')
  const { error } = await pasta.upload(caminho, pequena, { contentType: 'image/jpeg' })
  if (error) throw error
  const antiga = user.user_metadata?.foto
  const { error: falhou } = await supabase.auth.updateUser({ data: { foto: caminho } })
  if (falhou) {
    await pasta.remove([caminho]) // não deixa foto órfã
    throw falhou
  }
  if (antiga) await pasta.remove([antiga])
}

export async function removerFoto(user) {
  const antiga = user.user_metadata?.foto
  const { error } = await supabase.auth.updateUser({ data: { foto: null } })
  if (error) throw error
  if (antiga) await supabase.storage.from('arquivos').remove([antiga])
}

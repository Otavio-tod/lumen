import { useFoto } from '../lib/perfil'

// Foto redonda da pessoa; sem foto, mostra a primeira letra do nome
export function Avatar({ user, className = 'h-8 w-8 text-sm' }) {
  const url = useFoto(user?.user_metadata?.foto)
  const nome = user?.user_metadata?.nome || user?.email
  return url ? (
    <img src={url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <div className={`${className} flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-on-primary`}>
      {nome?.[0]?.toUpperCase()}
    </div>
  )
}

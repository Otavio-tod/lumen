// Blocos cinza piscando enquanto a página carrega (melhor que tela em branco)
export function Skeleton({ className = '' }) {
  return <div className={`esqueleto animate-pulse rounded-xl bg-line/70 ${className}`} />
}

export function SkeletonPagina() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72" />
      <div className="grid gap-4 pt-4 sm:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  )
}

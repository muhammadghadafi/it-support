export default function Skeleton({ className = "" }) {
  return <div className={`shimmer rounded-lg bg-slate-200/70 dark:bg-white/[0.06] ${className}`} aria-hidden="true" />
}

// Kerangka umum: kartu-kartu dengan baris teks
export function SkeletonCards({ count = 3, className = "" }) {
  return (
    <div className={`grid gap-4 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="surface space-y-3 p-5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonRows({ rows = 6 }) {
  return (
    <div className="surface divide-y divide-slate-100 dark:divide-white/5" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="hidden h-8 w-8 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}

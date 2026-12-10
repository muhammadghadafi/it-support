import Skeleton, { SkeletonCards } from "../ui/Skeleton"

// Fallback saat halaman lazy sedang dimuat
export default function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page">
      <Skeleton className="mb-2 h-3 w-24" />
      <Skeleton className="mb-8 h-8 w-64" />
      <SkeletonCards count={3} className="sm:grid-cols-3" />
    </div>
  )
}

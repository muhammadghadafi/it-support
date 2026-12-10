// Titik status realtime dengan cincin berdenyut
export default function LiveDot({ live }) {
  return (
    <span className="relative flex h-2.5 w-2.5">
      {live && <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-lime-400" />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${live ? "bg-lime-400" : "bg-slate-500"}`} />
    </span>
  )
}

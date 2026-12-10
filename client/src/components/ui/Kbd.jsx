export default function Kbd({ children }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-slate-200 bg-white px-1 font-mono text-[10px] font-medium text-slate-500 shadow-[0_1px_0_rgb(15_23_42/0.06)] dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
      {children}
    </kbd>
  )
}

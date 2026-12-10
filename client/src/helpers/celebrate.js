import confetti from "canvas-confetti"

// Perayaan kecil saat tiket ditutup (dilewati kalau user memilih "kurangi gerak")
export function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const colors = ["#22c3d6", "#0e7490", "#a3e635", "#ffffff"]
  confetti({ particleCount: 70, spread: 70, origin: { y: 0.7 }, colors, scalar: 0.9, disableForReducedMotion: true })
}

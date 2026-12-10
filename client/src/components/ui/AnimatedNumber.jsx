import { useEffect, useRef } from "react"
import { animate, useInView } from "motion/react"

// Angka yang menghitung naik saat terlihat di layar
export default function AnimatedNumber({ value, decimals = 0, suffix = "" }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (!inView || value === null || value === undefined) return
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        if (ref.current) ref.current.textContent = `${latest.toFixed(decimals)}${suffix}`
      },
    })
    return () => controls.stop()
  }, [inView, value, decimals, suffix])

  return (
    <span ref={ref} className="tabular-nums">
      {value === null || value === undefined ? "-" : `0${suffix}`}
    </span>
  )
}

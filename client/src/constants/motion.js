// Preset animasi dipakai ulang di seluruh app (motion/react)
export const spring = { type: "spring", stiffness: 420, damping: 34 }
export const softSpring = { type: "spring", stiffness: 220, damping: 26 }
export const easeOut = [0.22, 1, 0.36, 1]

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: easeOut } },
}

export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3 } },
}

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96, y: 6 },
  show: { opacity: 1, scale: 1, y: 0, transition: spring },
  exit: { opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.15 } },
}

export const stagger = (delay = 0.05) => ({
  hidden: {},
  show: { transition: { staggerChildren: delay } },
})

export const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: easeOut } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15 } },
}

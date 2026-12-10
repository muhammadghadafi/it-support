import { useEffect, useRef } from "react"

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

// Tombol resmi Google Identity Services; tidak tampil kalau client id belum diisi
export default function GoogleButton({ onCredential }) {
  const buttonRef = useRef(null)
  const callbackRef = useRef(onCredential)

  // simpan callback terbaru tanpa me-render ulang tombol Google
  useEffect(() => {
    callbackRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!CLIENT_ID) return
    let timer

    function render() {
      if (!window.google?.accounts?.id) {
        timer = setTimeout(render, 200) // script GSI dimuat async
        return
      }
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: ({ credential }) => callbackRef.current(credential),
      })
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        width: 360,
        text: "continue_with",
      })
    }

    render()
    return () => clearTimeout(timer)
  }, [])

  if (!CLIENT_ID) return null
  return <div ref={buttonRef} className="flex justify-center" />
}

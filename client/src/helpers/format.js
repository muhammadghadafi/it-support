const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : "-"
}

export function timeAgo(value) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (seconds < 60) return "just now"
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ]
  const [unit, size] = units.find(([, s]) => seconds >= s)
  const amount = Math.floor(seconds / size)
  return `${amount} ${unit}${amount > 1 ? "s" : ""} ago`
}

export function formatHours(hours) {
  if (hours === null || hours === undefined) return "-"
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 24) return `${hours} h`
  return `${Math.round((hours / 24) * 10) / 10} d`
}

// "Rudi (Teknisi)" → "RT": hanya huruf/angka yang dihitung
export function initials(name = "") {
  return name
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("")
}

// Potongan teks polos dari markdown untuk ringkasan kartu
export function excerpt(markdown = "") {
  return markdown
    .replace(/[#*_`>[\]()-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140)
}

// Perkiraan menit baca (±200 kata per menit)
export function readingTime(markdown = "") {
  return Math.max(1, Math.round(markdown.split(/\s+/).length / 200))
}

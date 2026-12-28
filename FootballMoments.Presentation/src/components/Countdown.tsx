import { useEffect, useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')

/** The time until midnight where the user is, when the next Daily Challenge starts. */
export function Countdown() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const seconds = Math.max(0, Math.floor((midnight.getTime() - now) / 1000))

  return (
    <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
      {pad(Math.floor(seconds / 3600))}:{pad(Math.floor((seconds % 3600) / 60))}:{pad(seconds % 60)}
    </strong>
  )
}

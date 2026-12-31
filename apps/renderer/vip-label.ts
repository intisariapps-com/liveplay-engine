/** Format the authoritative VIP balance for the customer's 3D nameplate. */
export function formatVipTimerLabel(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1_000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `VIP · ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

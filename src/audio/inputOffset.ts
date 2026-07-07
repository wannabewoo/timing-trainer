/** Global input offset (ms), persisted so future judgment logic (Week 4+) can compensate for measured output/input latency. */

const STORAGE_KEY = 'combo-timing-trainer:inputOffsetMs'
export const DEFAULT_INPUT_OFFSET_MS = -5.6

export function getInputOffsetMs(): number {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return DEFAULT_INPUT_OFFSET_MS
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : DEFAULT_INPUT_OFFSET_MS
}

export function setInputOffsetMs(ms: number): void {
  localStorage.setItem(STORAGE_KEY, String(ms))
}

/** Writes the default to localStorage on first run, without clobbering a value the user already adjusted. */
export function ensureInputOffsetPersisted(): number {
  if (localStorage.getItem(STORAGE_KEY) === null) setInputOffsetMs(DEFAULT_INPUT_OFFSET_MS)
  return getInputOffsetMs()
}

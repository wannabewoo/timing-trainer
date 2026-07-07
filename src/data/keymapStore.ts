import type { Keymap } from '../schema/combo.schema'

const STORAGE_PREFIX = 'combo-timing-trainer:keymap:'

export function loadKeymap(game: string): Keymap | null {
  const raw = localStorage.getItem(STORAGE_PREFIX + game)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Keymap
  } catch {
    return null
  }
}

export function saveKeymap(keymap: Keymap): void {
  localStorage.setItem(STORAGE_PREFIX + keymap.game, JSON.stringify(keymap))
}

/**
 * Minimal default keymap so Week 2 rendering has bindings to draw against.
 * The key-binding settings screen (Week 4+) is what lets a player change this.
 */
const DEFAULT_BINDINGS: Record<string, string> = {
  magnum_punch: 'KeyA',
  double_blast: 'KeyS',
  jump: 'Space',
}

export function getOrCreateKeymap(game: string): Keymap {
  const existing = loadKeymap(game)
  if (existing) return existing
  const keymap: Keymap = {
    game,
    bindings: Object.fromEntries(
      Object.entries(DEFAULT_BINDINGS).map(([skill, code]) => [skill, { type: 'key', code }]),
    ),
  }
  saveKeymap(keymap)
  return keymap
}

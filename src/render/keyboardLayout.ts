/**
 * Keyboard layout geometry (ANSI main block + arrow cluster, unit-width rows).
 * Ported from timing-lab.html. Pure geometry only — no drawing, no timing.
 */

export const GAP = '__gap'

export type KeyEntry = readonly [code: string, label: string, span?: number]

export const ROWS: readonly (readonly KeyEntry[])[] = [
  [
    ['Backquote', '`'],
    ['Digit1', '1'],
    ['Digit2', '2'],
    ['Digit3', '3'],
    ['Digit4', '4'],
    ['Digit5', '5'],
    ['Digit6', '6'],
    ['Digit7', '7'],
    ['Digit8', '8'],
    ['Digit9', '9'],
    ['Digit0', '0'],
    ['Minus', '-'],
    ['Equal', '='],
    ['Backspace', '⌫', 2],
  ],
  [
    ['Tab', 'Tab', 1.5],
    ['KeyQ', 'Q'],
    ['KeyW', 'W'],
    ['KeyE', 'E'],
    ['KeyR', 'R'],
    ['KeyT', 'T'],
    ['KeyY', 'Y'],
    ['KeyU', 'U'],
    ['KeyI', 'I'],
    ['KeyO', 'O'],
    ['KeyP', 'P'],
    ['BracketLeft', '['],
    ['BracketRight', ']'],
    ['Backslash', '\\', 1.5],
  ],
  [
    ['CapsLock', 'Caps', 1.75],
    ['KeyA', 'A'],
    ['KeyS', 'S'],
    ['KeyD', 'D'],
    ['KeyF', 'F'],
    ['KeyG', 'G'],
    ['KeyH', 'H'],
    ['KeyJ', 'J'],
    ['KeyK', 'K'],
    ['KeyL', 'L'],
    ['Semicolon', ';'],
    ['Quote', "'"],
    ['Enter', 'Enter', 2.25],
  ],
  [
    ['ShiftLeft', 'Shift', 2.25],
    ['KeyZ', 'Z'],
    ['KeyX', 'X'],
    ['KeyC', 'C'],
    ['KeyV', 'V'],
    ['KeyB', 'B'],
    ['KeyN', 'N'],
    ['KeyM', 'M'],
    ['Comma', ','],
    ['Period', '.'],
    ['Slash', '/'],
    ['ShiftRight', 'Shift', 2.75],
    [GAP, '', 1.5],
    ['ArrowUp', '▲'],
  ],
  [
    ['ControlLeft', 'Ctrl', 1.25],
    ['MetaLeft', 'Win', 1.25],
    ['AltLeft', 'Alt', 1.25],
    ['Space', 'Space', 6.25],
    ['AltRight', 'Alt', 1.25],
    ['MetaRight', 'Win', 1.25],
    ['ContextMenu', 'Menu', 1.25],
    ['ControlRight', 'Ctrl', 1.25],
    [GAP, '', 0.5],
    ['ArrowLeft', '◀'],
    ['ArrowDown', '▼'],
    ['ArrowRight', '▶'],
  ],
] as const

export const TOTAL_UNITS = 18.5
export const ROW_COUNT = ROWS.length
export const PAD = 6

export interface KeyColumn {
  code: string
  label: string
  /** left edge in px, within a canvas of the given width */
  x: number
  /** width in px */
  w: number
}

/** x/w only depend on width (row height doesn't affect them). Shared by keyboard + note-fall renderers so lanes line up. */
export function computeKeyColumns(width: number): KeyColumn[] {
  const u = (width - PAD * 2) / TOTAL_UNITS
  const columns: KeyColumn[] = []
  ROWS.forEach((row) => {
    let x = PAD
    row.forEach(([code, label, span]) => {
      const w = (span ?? 1) * u
      if (code !== GAP) {
        columns.push({ code, label, x: x + 2, w: w - 4 })
      }
      x += w
    })
  })
  return columns
}

export interface KeyRect extends KeyColumn {
  y: number
  h: number
  rowIndex: number
}

/** Full rects (x,y,w,h) for drawing the keyboard itself. */
export function computeKeyRects(width: number, height: number): KeyRect[] {
  const rowH = (height - PAD * 2) / ROW_COUNT
  const rects: KeyRect[] = []
  ROWS.forEach((row, ri) => {
    let x = PAD
    row.forEach(([code, label, span]) => {
      const u = (width - PAD * 2) / TOTAL_UNITS
      const w = (span ?? 1) * u
      if (code !== GAP) {
        rects.push({
          code,
          label,
          x: x + 2,
          y: PAD + ri * rowH + 2,
          w: w - 4,
          h: rowH - 4,
          rowIndex: ri,
        })
      }
      x += w
    })
  })
  return rects
}

/** Lane geometry (x-center, width) for a specific key code, used by the note-fall renderer. */
export function getKeyLane(width: number, code: string): { x: number; w: number } | undefined {
  const col = computeKeyColumns(width).find((c) => c.code === code)
  if (!col) return undefined
  return { x: col.x + col.w / 2, w: col.w }
}

import { useEffect, useRef } from 'react'
import type { Combo, Keymap } from '../schema/combo.schema'
import { getKeyLane } from './keyboardLayout'
import { fitCanvas } from './canvasUtils'

const GRID_COLOR = '#232B36'
const GRID_MS = 100
const TAP_BLOCK_H = 16
const NOTE_PALETTE = ['#E8B45A', '#5FA8D3', '#E0705A', '#8FBF7F', '#B08FE0', '#E0C25A']

export interface NoteFallCanvasProps {
  combo: Combo
  keymap: Keymap
  /** Current playback position in combo-relative ms (after offset/speed applied upstream). */
  nowMs: number
  /** How many ms of future notes are visible from the top of the canvas. */
  lookaheadMs?: number
  className?: string
}

function keyCodeForSkill(keymap: Keymap, skillId: string): string | undefined {
  const binding = keymap.bindings[skillId]
  return binding?.type === 'key' ? binding.code : undefined
}

function draw(canvas: HTMLCanvasElement, combo: Combo, keymap: Keymap, nowMs: number, lookaheadMs: number) {
  const { ctx, width, height } = fitCanvas(canvas)
  ctx.clearRect(0, 0, width, height)

  const pxPerMs = height / lookaheadMs
  const timeToY = (t: number) => height - (t - nowMs) * pxPerMs

  // 100ms scrolling grid
  ctx.strokeStyle = GRID_COLOR
  ctx.lineWidth = 1
  const firstGridT = Math.ceil(nowMs / GRID_MS) * GRID_MS
  for (let t = firstGridT; t <= nowMs + lookaheadMs; t += GRID_MS) {
    const y = timeToY(t)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  const colorForSkill = (skillId: string) => {
    const idx = combo.skills.findIndex((s) => s.id === skillId)
    return NOTE_PALETTE[Math.max(0, idx) % NOTE_PALETTE.length]
  }

  const graceMs = 150
  for (const note of combo.notes) {
    const noteEnd = note.start_ms + note.hold_ms
    if (noteEnd < nowMs - graceMs || note.start_ms > nowMs + lookaheadMs) continue

    const code = keyCodeForSkill(keymap, note.skill)
    if (!code) continue
    const lane = getKeyLane(width, code)
    if (!lane) continue

    ctx.fillStyle = colorForSkill(note.skill)
    if (note.hold_ms > 0) {
      const yHead = timeToY(note.start_ms)
      const yTail = timeToY(noteEnd)
      ctx.beginPath()
      ctx.roundRect(lane.x - lane.w / 2 + 2, yTail, lane.w - 4, yHead - yTail, 4)
      ctx.fill()
    } else {
      const yBottom = timeToY(note.start_ms)
      ctx.beginPath()
      ctx.roundRect(lane.x - lane.w / 2 + 2, yBottom - TAP_BLOCK_H, lane.w - 4, TAP_BLOCK_H, 4)
      ctx.fill()
    }
  }
}

/** Renders falling notes + a 100ms scrolling grid above the keyboard. No timing/judgment logic — nowMs is supplied by the caller. */
export function NoteFallCanvas({ combo, keymap, nowMs, lookaheadMs = 1500, className }: NoteFallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    draw(canvas, combo, keymap, nowMs, lookaheadMs)
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const redraw = () => draw(canvas, combo, keymap, nowMs, lookaheadMs)
    const observer = new ResizeObserver(redraw)
    observer.observe(canvas)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={canvasRef} className={className} style={{ width: '100%', height: '100%' }} />
}

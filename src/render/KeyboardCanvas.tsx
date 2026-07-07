import { useEffect, useRef } from 'react'
import { computeKeyRects, TOTAL_UNITS, type KeyRect } from './keyboardLayout'
import { fitCanvas } from './canvasUtils'

const COLOR_KEY_BG = '#1B222C'
const COLOR_KEY_LINE = '#2C3644'
const COLOR_BOUND_LINE = '#7A6234'
const COLOR_PRESSED_BG = '#E8B45A'
const COLOR_PRESSED_TEXT = '#141005'
const COLOR_BOUND_TEXT = '#DEE4EB'
const COLOR_UNBOUND_TEXT = '#4B5563'

export interface KeyboardCanvasProps {
  /** Skill ids are bound to these key codes — drawn highlighted. */
  boundKeys: ReadonlySet<string>
  /** Currently physically held key codes — drawn lit. */
  pressedKeys: ReadonlySet<string>
  className?: string
}

function draw(canvas: HTMLCanvasElement, rects: KeyRect[], boundKeys: ReadonlySet<string>, pressedKeys: ReadonlySet<string>) {
  const { ctx, width, height } = fitCanvas(canvas)
  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const avgUnitWidth = (width - 12) / TOTAL_UNITS

  for (const rect of rects) {
    const isBound = boundKeys.has(rect.code)
    const isPressed = pressedKeys.has(rect.code)

    ctx.beginPath()
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5)
    ctx.fillStyle = isPressed ? COLOR_PRESSED_BG : COLOR_KEY_BG
    ctx.fill()
    ctx.lineWidth = isBound ? 2 : 1
    ctx.strokeStyle = isBound ? COLOR_BOUND_LINE : COLOR_KEY_LINE
    ctx.stroke()

    ctx.fillStyle = isPressed ? COLOR_PRESSED_TEXT : isBound ? COLOR_BOUND_TEXT : COLOR_UNBOUND_TEXT
    ctx.font = (rect.w < avgUnitWidth * 1.2 ? '11px ' : '12px ') + 'system-ui, sans-serif'
    ctx.fillText(rect.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5)
  }
}

/** Renders the physical keyboard layout: bound keys highlighted, unbound dimmed, pressed keys lit. No timing logic. */
export function KeyboardCanvas({ boundKeys, pressedKeys, className }: KeyboardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const redraw = () => {
      const rect = canvas.getBoundingClientRect()
      const rects = computeKeyRects(rect.width, rect.height)
      draw(canvas, rects, boundKeys, pressedKeys)
    }

    redraw()
    const observer = new ResizeObserver(redraw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [boundKeys, pressedKeys])

  return <canvas ref={canvasRef} className={className} style={{ width: '100%', height: '100%' }} />
}

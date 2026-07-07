import { useCallback, useEffect, useRef, useState } from 'react'
import { PlaybackClock } from './PlaybackClock'
import { NoteCueScheduler } from './NoteCueScheduler'

export interface LoopSection {
  startMs: number
  endMs: number
}

export interface PlaybackEngine {
  nowMs: number
  playing: boolean
  speed: number
  loop: LoopSection | null
  play: () => void
  pause: () => void
  seek: (ms: number) => void
  setSpeed: (speed: number) => void
  setLoop: (loop: LoopSection | null) => void
}

/**
 * Drives the playback position from AudioContext.currentTime inside a requestAnimationFrame
 * loop. This is the only place the app reads the clock — never setTimeout/setInterval/Date.now.
 */
export function usePlaybackEngine(cueTimes: readonly number[], durationMs: number, wholeComboLoops: boolean): PlaybackEngine {
  const ctxRef = useRef<AudioContext | null>(null)
  const clockRef = useRef<PlaybackClock | null>(null)
  const schedulerRef = useRef<NoteCueScheduler | null>(null)
  const rafRef = useRef<number>(0)

  const [nowMs, setNowMs] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeedState] = useState(1)
  const [loop, setLoopState] = useState<LoopSection | null>(null)
  const loopRef = useRef<LoopSection | null>(null)

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      const ctx = new AudioContext()
      ctxRef.current = ctx
      clockRef.current = new PlaybackClock(ctx)
      schedulerRef.current = new NoteCueScheduler(ctx, clockRef.current)
    }
    return { ctx: ctxRef.current, clock: clockRef.current!, scheduler: schedulerRef.current! }
  }, [])

  useEffect(() => {
    const tick = () => {
      const clock = clockRef.current
      const scheduler = schedulerRef.current
      if (clock && clock.isPlaying) {
        let comboMs = clock.getComboMs()
        const activeLoop = loopRef.current
        if (activeLoop && comboMs >= activeLoop.endMs) {
          clock.seek(activeLoop.startMs)
          scheduler?.reset()
          comboMs = activeLoop.startMs
        } else if (!activeLoop && wholeComboLoops && durationMs > 0 && comboMs >= durationMs) {
          clock.seek(0)
          scheduler?.reset()
          comboMs = 0
        }
        scheduler?.update(cueTimes)
        setNowMs(comboMs)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [cueTimes, durationMs, wholeComboLoops])

  const play = useCallback(() => {
    const { ctx, clock } = ensureContext()
    void ctx.resume()
    clock.play(nowMs)
    setPlaying(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensureContext])

  const pause = useCallback(() => {
    clockRef.current?.pause()
    if (clockRef.current) setNowMs(clockRef.current.getComboMs())
    setPlaying(false)
  }, [])

  const seek = useCallback((ms: number) => {
    clockRef.current?.seek(ms)
    schedulerRef.current?.reset()
    setNowMs(ms)
  }, [])

  const setSpeed = useCallback((next: number) => {
    clockRef.current?.setSpeed(next)
    setSpeedState(next)
  }, [])

  const setLoop = useCallback((next: LoopSection | null) => {
    loopRef.current = next
    setLoopState(next)
  }, [])

  return { nowMs, playing, speed, loop, play, pause, seek, setSpeed, setLoop }
}

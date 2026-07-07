import { playBlip } from './blip'
import type { PlaybackClock } from './PlaybackClock'

const LOOKAHEAD_SEC = 0.12
const LATE_GRACE_SEC = 0.05

/**
 * Lookahead scheduler pattern from timing-lab.html: on each poll, schedule any cue whose
 * precise AudioContext time now falls within the lookahead window. Polled from a
 * requestAnimationFrame loop (see usePlaybackEngine) rather than setInterval.
 */
export class NoteCueScheduler {
  private ctx: AudioContext
  private clock: PlaybackClock
  private scheduled = new Set<number>()

  constructor(ctx: AudioContext, clock: PlaybackClock) {
    this.ctx = ctx
    this.clock = clock
  }

  /** Call when seeking or looping so cues in the revisited region can fire again. */
  reset(): void {
    this.scheduled.clear()
  }

  /** times: combo-relative ms of each cue (e.g. every note's start_ms), deduplicated by the caller. */
  update(times: readonly number[]): void {
    if (!this.clock.isPlaying) return
    const nowAudio = this.ctx.currentTime
    for (const t of times) {
      if (this.scheduled.has(t)) continue
      const audioTime = this.clock.comboMsToAudioTime(t)
      if (audioTime < nowAudio - LATE_GRACE_SEC) {
        this.scheduled.add(t) // missed the window (e.g. after a seek forward) — don't schedule late
        continue
      }
      if (audioTime <= nowAudio + LOOKAHEAD_SEC) {
        playBlip(this.ctx, audioTime)
        this.scheduled.add(t)
      }
    }
  }
}

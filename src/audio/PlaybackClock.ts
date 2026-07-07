/**
 * Maps combo-relative ms to/from AudioContext.currentTime. AudioContext.currentTime is the
 * single source of truth for elapsed time — this class never reads Date.now() or performance.now().
 */
export class PlaybackClock {
  private ctx: AudioContext
  private playing = false
  private speed = 1
  private baseAudioTime: number
  private baseComboMs = 0

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.baseAudioTime = ctx.currentTime
  }

  private rebase(comboMs: number): void {
    this.baseAudioTime = this.ctx.currentTime
    this.baseComboMs = comboMs
  }

  play(fromComboMs?: number): void {
    this.rebase(fromComboMs ?? this.getComboMs())
    this.playing = true
  }

  pause(): void {
    this.baseComboMs = this.getComboMs()
    this.playing = false
  }

  seek(comboMs: number): void {
    this.rebase(comboMs)
  }

  setSpeed(speed: number): void {
    this.rebase(this.getComboMs())
    this.speed = speed
  }

  getComboMs(): number {
    if (!this.playing) return this.baseComboMs
    return this.baseComboMs + (this.ctx.currentTime - this.baseAudioTime) * 1000 * this.speed
  }

  /** Inverse of getComboMs — the AudioContext time at which a given combo position occurs, for precise cue scheduling. */
  comboMsToAudioTime(comboMs: number): number {
    return this.baseAudioTime + (comboMs - this.baseComboMs) / 1000 / this.speed
  }

  get isPlaying(): boolean {
    return this.playing
  }

  get currentSpeed(): number {
    return this.speed
  }
}

/** A short tick sound scheduled at a precise AudioContext time. Ported from timing-lab.html. */
export function playBlip(ctx: AudioContext, time: number, accent = false): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.value = accent ? 1320 : 880
  osc.type = 'square'
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(accent ? 0.28 : 0.18, time + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)
  osc.connect(gain).connect(ctx.destination)
  osc.start(time)
  osc.stop(time + 0.06)
}

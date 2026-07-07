import { describe, expect, it } from 'vitest'
import {
  comboDurationMs,
  findUnboundSkills,
  normalizeCombo,
  validateCombo,
  type Combo,
  type Keymap,
} from './combo.schema'
import sampleCombo from '../../public/combos/maplestory/blaster/sample-combo.json'

describe('validateCombo', () => {
  it('accepts the valid sample combo', () => {
    const result = validateCombo(sampleCombo)
    expect(result.ok).toBe(true)
  })

  it('rejects a major schema version mismatch', () => {
    const result = validateCombo({ ...sampleCombo, schema_version: '2.0' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('지원하지 않는 스키마 버전'))).toBe(true)
    }
  })

  it('rejects duplicate skill ids', () => {
    const result = validateCombo({
      ...sampleCombo,
      skills: [
        { id: 'magnum_punch', name: '매그넘 펀치' },
        { id: 'magnum_punch', name: '중복' },
      ],
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('중복'))).toBe(true)
    }
  })

  it('rejects a note referencing an unknown skill', () => {
    const result = validateCombo({
      ...sampleCombo,
      notes: [{ skill: 'unknown_skill', start_ms: 0, hold_ms: 0 }],
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('skills에 정의되어 있지 않습니다'))).toBe(true)
    }
  })

  it('rejects negative start_ms', () => {
    const result = validateCombo({
      ...sampleCombo,
      notes: [{ skill: 'magnum_punch', start_ms: -10, hold_ms: 0 }],
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('start_ms'))).toBe(true)
    }
  })

  it('rejects negative hold_ms', () => {
    const result = validateCombo({
      ...sampleCombo,
      notes: [{ skill: 'magnum_punch', start_ms: 0, hold_ms: -5 }],
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('hold_ms'))).toBe(true)
    }
  })
})

describe('normalizeCombo', () => {
  it('sorts notes by start_ms ascending', () => {
    const combo = {
      ...sampleCombo,
      notes: [
        { skill: 'magnum_punch', start_ms: 620, hold_ms: 0 },
        { skill: 'magnum_punch', start_ms: 0, hold_ms: 0 },
        { skill: 'jump', start_ms: 120, hold_ms: 0 },
      ],
    } as Combo
    const result = normalizeCombo(combo)
    expect(result.notes.map((n) => n.start_ms)).toEqual([0, 120, 620])
  })

  it('defaults loop to false when missing', () => {
    const withoutLoop: Record<string, unknown> = { ...sampleCombo }
    delete withoutLoop.loop
    const result = normalizeCombo(withoutLoop as unknown as Combo)
    expect(result.loop).toBe(false)
  })
})

describe('findUnboundSkills', () => {
  it('returns skill ids missing from the keymap', () => {
    const combo = sampleCombo as Combo
    const keymap: Keymap = {
      game: 'maplestory',
      bindings: {
        magnum_punch: { type: 'key', code: 'KeyA' },
      },
    }
    expect(findUnboundSkills(combo, keymap)).toEqual(['double_blast', 'jump'])
  })

  it('returns an empty array when all skills are bound', () => {
    const combo = sampleCombo as Combo
    const keymap: Keymap = {
      game: 'maplestory',
      bindings: {
        magnum_punch: { type: 'key', code: 'KeyA' },
        double_blast: { type: 'key', code: 'KeyS' },
        jump: { type: 'key', code: 'Space' },
      },
    }
    expect(findUnboundSkills(combo, keymap)).toEqual([])
  })
})

describe('comboDurationMs', () => {
  it('returns the last note end time (start_ms + hold_ms)', () => {
    const combo = sampleCombo as Combo
    // last note starts at 620 (tap); double_blast ends at 250 + 300 = 550
    expect(comboDurationMs(combo)).toBe(620)
  })

  it('accounts for a hold that ends after the last tap', () => {
    const combo: Combo = {
      ...(sampleCombo as Combo),
      notes: [
        { skill: 'magnum_punch', start_ms: 0, hold_ms: 0 },
        { skill: 'double_blast', start_ms: 100, hold_ms: 1000 },
      ],
    }
    expect(comboDurationMs(combo)).toBe(1100)
  })
})

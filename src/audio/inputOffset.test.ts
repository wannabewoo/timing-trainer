import { afterEach, describe, expect, it } from 'vitest'
import { applyInputOffset, setInputOffsetMs } from './inputOffset'

describe('applyInputOffset', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('subtracts the stored offset from the raw deviation', () => {
    setInputOffsetMs(-5.6)
    expect(applyInputOffset(10)).toBeCloseTo(15.6)
  })
})

import { describe, expect, it } from 'vitest'
import { decide, nextStage, STAGES } from './canary'

describe('Canary', () => {
  it('단계는 1-10-50-100', () => {
    expect(STAGES).toEqual([1, 10, 50, 100])
    expect(nextStage(1)).toBe(10)
    expect(nextStage(50)).toBe(100)
    expect(nextStage(100)).toBe(100)
  })
  it('표본 부족이면 hold', () => {
    expect(decide({ requests: 5, errors: 5, p95Ms: 10 })).toBe('hold')
  })
  it('에러율 초과면 rollback', () => {
    expect(decide({ requests: 100, errors: 6, p95Ms: 10 })).toBe('rollback')
  })
  it('지연 초과면 rollback', () => {
    expect(decide({ requests: 100, errors: 0, p95Ms: 900 })).toBe('rollback')
  })
  it('정상이면 promote', () => {
    expect(decide({ requests: 100, errors: 5, p95Ms: 300 })).toBe('promote')
  })
})

import { describe, expect, it } from 'vitest'
import { assignVariant, CTA_COPY, CTA_EXPERIMENT } from './ab'
import { createTracker, summarize } from './tracker'
import { bucketOf, fnv1a } from '../lib/hash'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('hash', () => {
  it('FNV-1a 알려진 값', () => {
    expect(fnv1a('')).toBe(0x811c9dc5)
    expect(fnv1a('a')).toBe(0xe40c292c)
  })
  it('버킷은 0~99', () => {
    for (let i = 0; i < 100; i++) expect(bucketOf('k', `u${i}`)).toBeLessThan(100)
  })
})

describe('A/B 할당', () => {
  it('같은 사용자는 항상 같은 variant', () => {
    for (let i = 0; i < 50; i++) expect(assignVariant(CTA_EXPERIMENT, `u${i}`)).toBe(assignVariant(CTA_EXPERIMENT, `u${i}`))
  })
  it('50:50에 가깝게 분배', () => {
    const a = Array.from({ length: 4000 }, (_, i) => assignVariant(CTA_EXPERIMENT, `u${i}`)).filter((v) => v === 'A').length
    expect(a / 4000).toBeGreaterThan(0.46)
    expect(a / 4000).toBeLessThan(0.54)
  })
  it('splitA 0/100 경계', () => {
    expect(assignVariant({ key: 'x', splitA: 0 }, 'u')).toBe('B')
    expect(assignVariant({ key: 'x', splitA: 100 }, 'u')).toBe('A')
  })
  it('variant 문구', () => {
    expect(CTA_COPY.A('Count is 1')).toBe('Count is 1')
    expect(CTA_COPY.B('Count is 1')).toContain('+1')
  })
})

describe('이벤트 추적', () => {
  it('exposure는 사용자당 1회, click은 매번 기록하고 sink로 전달', () => {
    const sent: string[] = []
    const t = createTracker(memory(), (e) => sent.push(e.name), () => 1)
    expect(t.track('exposure', 'e', 'A', 'u1')).toBe(true)
    expect(t.track('exposure', 'e', 'A', 'u1')).toBe(false)
    t.track('click', 'e', 'A', 'u1')
    t.track('click', 'e', 'A', 'u1')
    expect(t.events()).toHaveLength(3)
    expect(sent).toEqual(['exposure', 'click', 'click'])
  })
  it('깨진 저장소 값은 빈 배열로 복구', () => {
    const s = memory()
    s.setItem('dau_oss.events', '{broken')
    expect(createTracker(s).events()).toEqual([])
  })
  it('variant별 전환율 요약', () => {
    const t = createTracker(memory())
    t.track('exposure', 'e', 'A', 'u1')
    t.track('exposure', 'e', 'A', 'u2')
    t.track('click', 'e', 'A', 'u1')
    t.track('exposure', 'e', 'B', 'u3')
    t.track('goal', 'e', 'B', 'u3')
    const s = summarize(t.events())
    expect(s.A).toEqual({ exposures: 2, users: 2, clicks: 1, conversionRate: 0.5 })
    expect(s.B.conversionRate).toBe(0)
  })
  it('노출 없는 variant 전환율은 0', () => {
    expect(summarize([{ name: 'click', experiment: 'e', variant: 'B', userId: 'u', ts: 0 }]).B.conversionRate).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { evaluateAll, flagEnvName, isEnabled } from './flags'

const ctx = (userId: string, appEnv = 'production', env: Record<string, string> = {}) => ({ userId, appEnv, env })

describe('Feature Flag', () => {
  it('환경 변수 이름을 만든다', () => {
    expect(flagEnvName('newCounterUI')).toBe('VITE_FLAG_NEW_COUNTER_UI')
  })
  it('환경 변수 강제값이 최우선이다', () => {
    expect(isEnabled('darkMode', ctx('legacy-user', 'production', { VITE_FLAG_DARK_MODE: 'on' }))).toBe(true)
    expect(isEnabled('newCounterUI', ctx('qa-1', 'production', { VITE_FLAG_NEW_COUNTER_UI: 'off' }))).toBe(false)
    expect(isEnabled('celebration', ctx('u', 'production', { VITE_FLAG_CELEBRATION: 'true' }))).toBe(true)
    expect(isEnabled('darkMode', ctx('u', 'production', { VITE_FLAG_DARK_MODE: 'false' }))).toBe(false)
  })
  it('대상 사용자 deny/allow', () => {
    expect(isEnabled('darkMode', ctx('legacy-user'))).toBe(false)
    expect(isEnabled('darkMode', ctx('someone'))).toBe(true)
    expect(isEnabled('newCounterUI', ctx('designer'))).toBe(true)
  })
  it('환경 기준', () => {
    expect(isEnabled('statsPanel', ctx('u', 'production'))).toBe(false)
    expect(isEnabled('statsPanel', ctx('u', 'preview'))).toBe(true)
    expect(isEnabled('statsPanel', ctx('admin', 'production'))).toBe(true)
  })
  it('비율 롤아웃은 결정적이고 대략 비율을 따른다', () => {
    const on = Array.from({ length: 2000 }, (_, i) => isEnabled('newCounterUI', ctx(`user-${i}`))).filter(Boolean).length
    expect(on / 2000).toBeGreaterThan(0.45)
    expect(on / 2000).toBeLessThan(0.55)
    expect(isEnabled('newCounterUI', ctx('user-7'))).toBe(isEnabled('newCounterUI', ctx('user-7')))
  })
  it('기본값 사용 및 evaluateAll', () => {
    const all = evaluateAll(ctx('x'), { darkMode: { defaultOn: true }, newCounterUI: { defaultOn: false }, statsPanel: { defaultOn: false }, celebration: { defaultOn: true } })
    expect(all).toEqual({ darkMode: true, newCounterUI: false, statsPanel: false, celebration: true })
  })
})

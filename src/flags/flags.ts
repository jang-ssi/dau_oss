import { bucketOf } from '../lib/hash'

export type FlagKey = 'newCounterUI' | 'darkMode' | 'statsPanel' | 'celebration'

export interface FlagRule {
  /** 기본값 */
  defaultOn: boolean
  /** 0~100. 지정하면 해시 버킷 기준 비율 롤아웃 */
  rolloutPercent?: number
  /** 항상 켜는 사용자 */
  allowUsers?: string[]
  /** 항상 끄는 사용자 */
  denyUsers?: string[]
  /** 켜지는 환경 (production / preview / development) */
  environments?: string[]
}

export const FLAG_RULES: Record<FlagKey, FlagRule> = {
  newCounterUI: { defaultOn: false, rolloutPercent: 50, allowUsers: ['qa-1', 'designer'] },
  darkMode: { defaultOn: true, denyUsers: ['legacy-user'] },
  statsPanel: { defaultOn: true, environments: ['development', 'preview'], allowUsers: ['admin'] },
  celebration: { defaultOn: false, rolloutPercent: 10 },
}

export interface FlagContext {
  userId: string
  appEnv: string
  /** VITE_FLAG_<KEY>=on|off 환경 변수 */
  env: Record<string, string | undefined>
}

const envName = (key: string) => `VITE_FLAG_${key.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}`

/**
 * 우선순위: 환경 변수 강제값 > denyUsers > allowUsers > environments > rolloutPercent > defaultOn
 */
export function isEnabled(key: FlagKey, ctx: FlagContext, rules = FLAG_RULES): boolean {
  const rule = rules[key]
  const forced = ctx.env[envName(key)]?.toLowerCase()
  if (forced === 'on' || forced === 'true') return true
  if (forced === 'off' || forced === 'false') return false
  if (rule.denyUsers?.includes(ctx.userId)) return false
  if (rule.allowUsers?.includes(ctx.userId)) return true
  if (rule.environments && !rule.environments.includes(ctx.appEnv)) return false
  if (rule.rolloutPercent !== undefined) return bucketOf(key, ctx.userId) < rule.rolloutPercent
  return rule.defaultOn
}

export function evaluateAll(ctx: FlagContext, rules = FLAG_RULES): Record<FlagKey, boolean> {
  return Object.fromEntries(
    (Object.keys(rules) as FlagKey[]).map((k) => [k, isEnabled(k, ctx, rules)]),
  ) as Record<FlagKey, boolean>
}

export { envName as flagEnvName }

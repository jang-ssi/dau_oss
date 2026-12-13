export const STAGES = [1, 10, 50, 100] as const

export interface HealthSample {
  requests: number
  errors: number
  p95Ms: number
}

export interface Thresholds {
  maxErrorRate: number
  maxP95Ms: number
  minRequests: number
}

export const DEFAULT_THRESHOLDS: Thresholds = { maxErrorRate: 0.05, maxP95Ms: 800, minRequests: 20 }

export type Decision = 'promote' | 'rollback' | 'hold'

/** 헬스 지표로 다음 행동을 결정한다. 표본이 부족하면 hold. */
export function decide(h: HealthSample, t: Thresholds = DEFAULT_THRESHOLDS): Decision {
  if (h.requests < t.minRequests) return 'hold'
  if (h.errors / h.requests > t.maxErrorRate || h.p95Ms > t.maxP95Ms) return 'rollback'
  return 'promote'
}

/** 현재 비율의 다음 단계. 100이면 그대로. */
export function nextStage(current: number): number {
  return STAGES.find((s) => s > current) ?? 100
}

import { bucketOf } from '../lib/hash'

export type Variant = 'A' | 'B'

export interface Experiment {
  key: string
  /** A의 비율(0~100). 나머지는 B */
  splitA: number
}

export const CTA_EXPERIMENT: Experiment = { key: 'cta-copy-v1', splitA: 50 }

/** 같은 사용자는 항상 같은 variant를 받는다(해시 기반 결정적 할당). */
export function assignVariant(exp: Experiment, userId: string): Variant {
  return bucketOf(exp.key, userId) < exp.splitA ? 'A' : 'B'
}

export const CTA_COPY: Record<Variant, (n: string) => string> = {
  A: (n) => n,
  B: (n) => `👆 눌러서 +1 (${n})`,
}

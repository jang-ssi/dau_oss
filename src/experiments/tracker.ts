export type EventName = 'exposure' | 'click' | 'goal'

export interface TrackedEvent {
  name: EventName
  experiment: string
  variant: string
  userId: string
  ts: number
}

export interface KVStorage {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}

const KEY = 'dau_oss.events'

/** 이벤트를 저장소에 쌓고, 선택적으로 sink(서버 전송 등)에도 보낸다. exposure는 사용자당 1회만 기록. */
export function createTracker(storage: KVStorage, sink?: (e: TrackedEvent) => void, now = () => Date.now()) {
  const load = (): TrackedEvent[] => {
    try {
      return JSON.parse(storage.getItem(KEY) ?? '[]') as TrackedEvent[]
    } catch {
      return []
    }
  }
  return {
    track(name: EventName, experiment: string, variant: string, userId: string): boolean {
      const events = load()
      if (name === 'exposure' && events.some((e) => e.name === 'exposure' && e.experiment === experiment && e.userId === userId)) {
        return false
      }
      const ev = { name, experiment, variant, userId, ts: now() }
      events.push(ev)
      storage.setItem(KEY, JSON.stringify(events))
      sink?.(ev)
      return true
    },
    events: load,
  }
}

export interface VariantSummary {
  exposures: number
  users: number
  clicks: number
  conversionRate: number
}

/** variant별 노출·클릭·전환율(클릭한 사용자 / 노출 사용자) */
export function summarize(events: TrackedEvent[]): Record<string, VariantSummary> {
  const out: Record<string, VariantSummary> = {}
  const exposed: Record<string, Set<string>> = {}
  const clicked: Record<string, Set<string>> = {}
  for (const e of events) {
    out[e.variant] ??= { exposures: 0, users: 0, clicks: 0, conversionRate: 0 }
    exposed[e.variant] ??= new Set()
    clicked[e.variant] ??= new Set()
    if (e.name === 'exposure') {
      out[e.variant].exposures++
      exposed[e.variant].add(e.userId)
    } else if (e.name === 'click') {
      out[e.variant].clicks++
      clicked[e.variant].add(e.userId)
    }
  }
  for (const v of Object.keys(out)) {
    out[v].users = exposed[v].size
    out[v].conversionRate = exposed[v].size === 0 ? 0 : [...clicked[v]].filter((u) => exposed[v].has(u)).length / exposed[v].size
  }
  return out
}

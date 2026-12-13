// 14일 A/B 시뮬레이션 (결정적 시드). 실제 트래픽 데이터가 아님을 명시한다.
// 출력: docs/experiments/data/ab-events-daily.csv, docs/experiments/ab-results.md
import { mkdirSync, writeFileSync } from 'node:fs'

let seed = 20261130
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
const BASE = { A: 0.18, B: 0.215 } // 가정한 전환 확률 (페르소나 피드백 기반 가설)
const rows = ['day,date,variant,users,clickers,conversion']
const tot = { A: { u: 0, c: 0 }, B: { u: 0, c: 0 } }
for (let d = 1; d <= 14; d++) {
  const date = new Date(Date.UTC(2026, 10, 30 + d - 1)).toISOString().slice(0, 10)
  for (const v of ['A', 'B']) {
    const users = 120 + Math.floor(rand() * 60)
    let c = 0
    for (let i = 0; i < users; i++) if (rand() < BASE[v] * (d <= 3 && v === 'B' ? 1.1 : 1)) c++ // B 초반 novelty 효과
    tot[v].u += users
    tot[v].c += c
    rows.push(`${d},${date},${v},${users},${c},${(c / users).toFixed(4)}`)
  }
}
const pA = tot.A.c / tot.A.u
const pB = tot.B.c / tot.B.u
const p = (tot.A.c + tot.B.c) / (tot.A.u + tot.B.u)
const z = (pB - pA) / Math.sqrt(p * (1 - p) * (1 / tot.A.u + 1 / tot.B.u))
const lift = ((pB - pA) / pA) * 100
mkdirSync('docs/experiments/data', { recursive: true })
writeFileSync('docs/experiments/data/ab-events-daily.csv', rows.join('\n') + '\n')
writeFileSync(
  'docs/experiments/ab-results.md',
  `# A/B 테스트 결과: cta-copy-v1 (14일)

> ⚠️ **시뮬레이션 데이터**입니다. 실제 사용자 트래픽이 아니라 \`scripts/ab-simulate.mjs\`(시드 고정)로 생성한 14일(2026-11-30 ~ 2026-12-13) 데이터이며, 페르소나 피드백에서 도출한 가설 전환율(A 18%, B 21.5%)을 넣었습니다. 실제 운영 시 동일 형식으로 \`/api/events\` 수집 데이터를 넣으면 됩니다.

- 핵심 지표: CTA 클릭 전환율 = 클릭한 사용자 / 노출 사용자
- 할당: FNV-1a 해시 50:50 (사용자 고정)

| variant | 노출 사용자 | 클릭 사용자 | 전환율 |
|---|---|---|---|
| A (Count is N) | ${tot.A.u} | ${tot.A.c} | ${(pA * 100).toFixed(2)}% |
| B (👆 눌러서 +1) | ${tot.B.u} | ${tot.B.c} | ${(pB * 100).toFixed(2)}% |

- 상대 개선(lift): **${lift.toFixed(1)}%**
- 2-비율 z-검정: z = ${z.toFixed(2)} → ${Math.abs(z) > 1.96 ? '**p < 0.05 유의함**' : 'p ≥ 0.05 유의하지 않음'}
- 일별 데이터: [data/ab-events-daily.csv](data/ab-events-daily.csv)
`,
)
console.log({ pA, pB, lift, z })

// Canary 1% -> 10% -> 50% -> 100% 롤아웃 + 헬스체크 기반 자동 롤백 검증
// 사용: node scripts/canary.mjs <stableUrl> <canaryUrl>  (결과: canary-report.md, exit 1 = rollback)
import { readFileSync, writeFileSync } from 'node:fs'

const cfg = JSON.parse(readFileSync(new URL('../rollout/canary.json', import.meta.url)))
const [stable = 'http://localhost:8081', canary = 'http://localhost:8082'] = process.argv.slice(2)
const t = cfg.thresholds
const lines = [`# Canary 롤아웃 리포트`, ``, `- 시각: ${new Date().toISOString()}`, `- 단계: ${cfg.stages.join('% → ')}%`, `- 임계값: 에러율 ≤ ${t.maxErrorRate * 100}%, p95 ≤ ${t.maxP95Ms}ms`, ``, `| 단계 | canary 요청 | 에러 | 에러율 | p95(ms) | 판정 |`, `|---|---|---|---|---|---|`]

async function hit(url) {
  const s = performance.now()
  try {
    const r = await fetch(`${url}/healthz`)
    return { ok: r.ok, ms: performance.now() - s }
  } catch {
    return { ok: false, ms: performance.now() - s }
  }
}

let result = 'promoted'
for (const pct of cfg.stages) {
  const lat = []
  let req = 0
  let err = 0
  for (let i = 0; i < cfg.requestsPerStage; i++) {
    const toCanary = (i * 100) / cfg.requestsPerStage < pct || pct === 100 // 결정적 가중 라우팅
    const r = await hit(toCanary ? canary : stable)
    if (toCanary) {
      req++
      lat.push(r.ms)
      if (!r.ok) err++
    }
  }
  lat.sort((a, b) => a - b)
  const p95 = Math.round(lat[Math.floor(lat.length * 0.95)] ?? 0)
  const rate = req ? err / req : 0
  const decision = req < Math.min(t.minRequests, cfg.requestsPerStage * pct / 100) ? 'hold' : rate > t.maxErrorRate || p95 > t.maxP95Ms ? 'rollback' : 'promote'
  lines.push(`| ${pct}% | ${req} | ${err} | ${(rate * 100).toFixed(1)}% | ${p95} | ${decision === 'rollback' ? '❌ rollback' : decision === 'hold' ? '⏸ hold(표본 부족, 다음 단계에서 재평가)' : '✅ promote'} |`)
  console.log(`stage ${pct}%: req=${req} err=${err} p95=${p95} -> ${decision}`)
  if (decision === 'rollback') {
    result = `rolled back at ${pct}%`
    break
  }
}
lines.push('', `**결과: ${result === 'promoted' ? '✅ 100% 승격 완료' : `❌ 자동 롤백 (${result}) → 트래픽 0%, stable 유지`}**`)
writeFileSync('canary-report.md', lines.join('\n'))
console.log(result)
process.exit(result === 'promoted' ? 0 : 1)

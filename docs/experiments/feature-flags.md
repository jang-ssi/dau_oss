# Feature Flag · A/B 테스트 · Canary (11주차)

## Feature Flag (4개) — `src/flags/flags.ts`

| 플래그 | 기본 | 제어 기준 |
|---|---|---|
| `newCounterUI` | off | 50% 비율 롤아웃(해시 버킷), `qa-1`·`designer` 사용자 항상 ON |
| `darkMode` | on | `legacy-user` 사용자 제외 |
| `statsPanel` | on | `development`·`preview` 환경에서만, `admin` 사용자는 어디서나 |
| `celebration` | off | 10% 롤아웃 |

우선순위: **환경 변수 강제값 `VITE_FLAG_<KEY>=on|off`** > denyUsers > allowUsers > 환경 > 비율 > 기본값

```bash
VITE_FLAG_NEW_COUNTER_UI=off npm run build   # 환경 변수로 강제 OFF (킬 스위치)
```
대상 사용자 지정: `https://jang-ssi.github.io/dau_oss/?user=admin` 처럼 `?user=` 로 사용자 ID를 지정합니다(미지정 시 localStorage 익명 ID).

## A/B 테스트 — `src/experiments/ab.ts`, `tracker.ts`
- 실험 `cta-copy-v1`: A = `Count is N`, B = `👆 눌러서 +1 (Count is N)`, 50:50
- **할당 일관성**: `FNV-1a(experimentKey:userId) % 100` 로 결정 → 같은 사용자는 기기·세션이 달라도 같은 variant (테스트: `ab.test.ts`)
- **이벤트 추적**: `exposure`(사용자당 1회), `click` 을 localStorage에 적재 + `console.info('[experiment]', …)` 로그 + 서버 `/api/events` 수집 가능, `summarize()` 로 variant별 전환율 계산
- 실험 로그: [`ab-results.md`](ab-results.md), [`data/ab-events-daily.csv`](data/ab-events-daily.csv)

## Canary 1% → 10% → 50% → 100% (선택) — `rollout/canary.json`, `scripts/canary.mjs`, `.github/workflows/canary.yml`
- stable/canary 서버를 띄우고 단계별로 가중 라우팅, canary의 에러율·p95를 측정
- 에러율 > 5% 또는 p95 > 800ms 이면 **자동 롤백**(트래픽 0%, stable 유지)
- CI에서 두 시나리오를 검증: `healthy` → 100% 승격, `faulty`(에러 30% 주입) → 10% 단계에서 롤백

# 테스트 · TDD 기록 (12주차)

## 결과
- 단위 테스트: Vitest 28개, 커버리지 **100%** (lines/branches/functions/statements, 임계값 80% — `vitest.config.ts`)
- CI: `.github/workflows/test-coverage.yml` → 커버리지 미달 시 실패, `coverage/` 아티팩트 + Job Summary 표
- E2E(선택): Playwright `e2e/ab-flow.spec.ts` 1개 시나리오, 실패 시 `test-results/` 스크린샷 아티팩트 업로드

## TDD Red-Green-Refactor — 핵심 기능 5개

| # | 기능 | Red (실패 테스트) | Green (최소 구현) | Refactor |
|---|---|---|---|---|
| 1 | 해시 버킷팅 `fnv1a/bucketOf` | 알려진 FNV-1a 값·0~99 범위 테스트 | 32bit FNV-1a 구현 | `Math.imul` + `>>>0` 로 정수 오버플로 정리, flagkit 패키지와 공유 |
| 2 | Feature Flag 평가 `isEnabled` | 환경변수 > deny > allow > env > rollout 우선순위 테스트 | if 체인 구현 | **실제 Red 발생**: `newCounterUI` → `VITE_FLAG_NEW_COUNTER_U_I` 로 변환되어 2개 테스트 실패 → 정규식을 `([a-z])([A-Z])` 로 수정해 Green |
| 3 | A/B 결정적 할당 `assignVariant` | 같은 사용자 동일 variant, 50:50 ±4%, splitA 0/100 경계 | 버킷 < splitA → A | variant 문구를 `CTA_COPY` 맵으로 분리 |
| 4 | 이벤트 추적 `createTracker` | exposure 1회 제한, sink 전달, 깨진 저장소 복구 | localStorage 배열 적재 | `now`·`storage` 주입으로 테스트 가능하게 |
| 5 | 실험 요약 `summarize` | variant별 노출·클릭·전환율 | Set으로 사용자 집계 | 노출 없는 variant 0 처리 |
| 6 | Canary 판정 `decide/nextStage` | hold/rollback(에러율·지연)/promote | 임계값 비교 | 임계값을 `rollout/canary.json` 으로 외부화 |

## 레거시 코드 테스트 보강 후 리팩토링
- 레거시 `src/lib/counter.ts` 는 기존 테스트(7개)를 **변경 없이 유지**한 상태에서 `App.tsx` 를 Flag/A·B 구조로 리팩토링 → 기존 테스트 전부 통과로 동작 보존 확인
- 커버리지 대상에 `src/lib/**` 포함, 100% 유지

# @jang-ssi/dau-flagkit

GitHub Packages에 배포되는 Feature Flag / A/B 할당 유틸리티입니다.

```bash
echo "@jang-ssi:registry=https://npm.pkg.github.com" >> .npmrc
npm install @jang-ssi/dau-flagkit
```

```js
import { assignVariant, inRollout } from '@jang-ssi/dau-flagkit'
assignVariant('cta-copy', 'user-42') // 'A' | 'B' (항상 같은 값)
inRollout('newCounterUI', 'user-42', 10) // 10% 롤아웃 포함 여부
```

## 버전 이력
- 1.0.0: 최초 배포 (fnv1a, bucket, inRollout, assignVariant)
- 1.0.1: assignVariant 가중치 합이 100 미만일 때 마지막 variant로 보정 문서화, README 보강

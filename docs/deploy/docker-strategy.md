# Docker 기반 배포 파이프라인 전략 (10주차)

## 전체 흐름

```
PR ──► CI(lint/test/coverage) ──► Docker 빌드 + 컨테이너 헬스 검증 ──► PR Preview(Pages /pr-preview/pr-N/)
main ─► Pages 배포(/dau_oss/) ─► Docker 빌드 ─► GHCR push(:sha, :latest) ─► Render 배포 훅 ─► /healthz 확인
                                                                      └► Uptime Monitor(30분) ─► 실패 시 incident 이슈
```

| 단계 | 워크플로우 | 산출물 |
|---|---|---|
| 프런트엔드 배포 | `.github/workflows/pages.yml` | https://jang-ssi.github.io/dau_oss/ |
| PR 프리뷰 | `.github/workflows/pr-preview.yml` | `https://jang-ssi.github.io/dau_oss/pr-preview/pr-<N>/` (PR 코멘트) |
| 이미지 빌드/검증/푸시 | `.github/workflows/docker.yml` | `ghcr.io/jang-ssi/dau_oss:<sha>` |
| 클라우드 배포 | `.github/workflows/cloud-deploy.yml` | Render 컨테이너 서비스 (`render.yaml`) |
| 모니터링 | `.github/workflows/uptime-monitor.yml` | 헬스 리포트, incident 이슈 |

## 설계 원칙
1. **Build once, deploy many**: 이미지는 커밋 SHA 태그로 한 번만 빌드하고 같은 이미지를 배포한다. `latest`는 편의용.
2. **멀티 스테이지 빌드**: 빌드 단계(node + devDeps)와 런타임 단계(dist + 무의존성 서버)를 분리해 이미지 크기와 공격면을 줄인다. 런타임은 `USER node`(non-root).
3. **헬스체크 3중화**: Dockerfile `HEALTHCHECK`, CI의 컨테이너 기동 검증(`/healthz`), 배포 후 원격 헬스체크 + 정기 Uptime 모니터.
4. **롤백**: 이전 SHA 태그 이미지로 배포 훅을 다시 호출(`imgURL=...:<이전 sha>`)하면 즉시 롤백. 11주차 Canary 스크립트가 자동 롤백 판정을 담당.
5. **시크릿 최소화**: GHCR은 `GITHUB_TOKEN`, Render는 배포 훅 URL 하나만 Secret으로 둔다.

## 로컬 실행
```bash
docker run --rm -p 8080:8080 ghcr.io/jang-ssi/dau_oss:latest
curl localhost:8080/healthz   # {"status":"ok","version":"<sha>",...}
```

## 클라우드 설정 (1회)
1. Render에서 **New → Blueprint** 로 이 저장소의 `render.yaml` 선택 (또는 Web Service → Existing Image `ghcr.io/jang-ssi/dau_oss:latest`, Health Check Path `/healthz`).
2. Settings → Deploy Hook URL을 저장소 Secret `RENDER_DEPLOY_HOOK` 에, 서비스 URL을 Variable `RENDER_URL` 에 등록.
3. 이후 main 머지마다 자동 배포 + 헬스체크.

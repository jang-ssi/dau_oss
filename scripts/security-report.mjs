// npm audit / snyk JSON을 마크다운 리포트로 변환한다.
import { readFileSync } from 'node:fs'

const read = (p) => {
  try {
    return JSON.parse(readFileSync(p, 'utf8'))
  } catch {
    return {}
  }
}
const audit = read(process.argv[2] ?? 'audit.json')
const snyk = read(process.argv[3] ?? 'snyk.json')
const v = audit.metadata?.vulnerabilities ?? {}
const rows = Object.entries(audit.vulnerabilities ?? {})
  .map(([name, x]) => `| ${name} | ${x.severity} | ${x.range ?? ''} | ${x.fixAvailable ? '가능' : '불가'} |`)
  .join('\n')

console.log(`# 🔒 보안 스캔 리포트

- 생성: ${new Date().toISOString()}
- 도구: npm audit${snyk.skipped ? ` (Snyk: ${snyk.skipped})` : ' + Snyk'}

## npm audit 요약

| critical | high | moderate | low | info | total |
|---|---|---|---|---|---|
| ${v.critical ?? 0} | ${v.high ?? 0} | ${v.moderate ?? 0} | ${v.low ?? 0} | ${v.info ?? 0} | ${v.total ?? 0} |

${rows ? `| 패키지 | 심각도 | 범위 | 수정 |\n|---|---|---|---|\n${rows}` : '✅ 발견된 취약점이 없습니다.'}

## Snyk
${snyk.skipped ? '- 건너뜀: ' + snyk.skipped : `- 취약점 ${snyk.uniqueCount ?? (snyk.vulnerabilities?.length ?? 0)}건`}
`)

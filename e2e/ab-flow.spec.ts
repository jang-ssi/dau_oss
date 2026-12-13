import { expect, test } from '@playwright/test'

// 시나리오: admin 사용자가 접속 → 플래그 패널 확인 → CTA를 10번 눌러 카운트가 오르고 이벤트가 기록된다.
test('A/B CTA 클릭 시나리오', async ({ page }) => {
  await page.goto('/?user=admin')
  await expect(page.getByTestId('flag-panel')).toContainText('statsPanel: ON')
  const cta = page.getByTestId('cta')
  for (let i = 0; i < 10; i++) await cta.click()
  await expect(cta).toContainText('Count is 10')
  const events = await page.evaluate(() => JSON.parse(localStorage.getItem('dau_oss.events') ?? '[]'))
  expect(events.filter((e: { name: string }) => e.name === 'exposure')).toHaveLength(1)
  expect(events.filter((e: { name: string }) => e.name === 'click')).toHaveLength(10)
})

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * P3-M7 accessibility scan (axe-core, WCAG 2.0/2.1 A and AA rules) of the main public pages against the stub API.
 * Serious and critical violations fail the test; moderate and minor ones are printed for the report.
 */
const PAGES = [
  '/',
  '/nia_wairimu',
  '/opportunities',
  '/articles',
  '/join',
  '/legal/terms',
];

for (const path of PAGES) {
  test(`axe: ${path} has no serious or critical violations`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const rest = results.violations.filter((v) => v.impact !== 'serious' && v.impact !== 'critical');
    if (rest.length) {
      console.warn(`${path}: ${rest.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`).join(', ')}`);
    }
    const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      blocking.map((v) => `${v.id} [${v.impact}]: ${v.nodes.map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`),
    ).toEqual([]);
  });
}

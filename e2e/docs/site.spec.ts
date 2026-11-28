import { expect, test as base } from '@playwright/test';
import corePackage from '../../packages/core/package.json' with { type: 'json' };

const { version } = corePackage;

const test = base.extend<{ browserErrors: string[] }>({
  browserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' && /hydration|mismatch/i.test(message.text())) {
          errors.push(message.text());
        }
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

test('offers frameworks before the live demo and a copyable, complete React quickstart', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('five minutes');
  await expect(page.locator('.VPHomeHero .tagline')).toContainText('In-app product tours');
  await expect(page.locator('.preview-note')).toContainText(`Onboarding Kit v${version}`);
  const frameworks = await page.locator('.framework-grid').boundingBox();
  const demo = await page.locator('.live-tour').boundingBox();
  expect(frameworks!.y + frameworks!.height).toBeLessThan(demo!.y);
  for (const name of ['React', 'Next.js', 'Vue', 'Angular', 'Vanilla JS']) {
    const link = page.getByRole('link', { name: `${name} quickstart`, exact: true });
    await expect(link).toBeVisible();
    await expect(link.locator('svg path')).toHaveAttribute('d', /.+/);
    await expect(link.locator('.framework-mark')).toHaveAttribute('aria-hidden', 'true');
  }
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy install command' }).click();
  await expect(page.locator('.docs-install-status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'pnpm add @formriff/onboarding',
  );
  await page.screenshot({ path: testInfo.outputPath('home-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: 'React quickstart', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('React: your first tour');
  await expect(
    page.getByText('pnpm add @formriff/onboarding-react @formriff/onboarding', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.warning .custom-block-title')).toHaveText(`Version ${version}`);
  const example = page.locator('div.language-tsx').first();
  await expect(example).toContainText('<OnboardingProvider options={options}>');
  await example.hover();
  await example.locator('button.copy').click();
  const copied = await page.evaluate(() => window.navigator.clipboard.readText());
  expect(copied).toContain("kit.start('welcome')");
  expect(copied).toContain('export default function App()');

  const demoSection = page.getByRole('region', { name: 'Live React tour' });
  await demoSection.getByRole('button', { name: 'Show me around' }).click();
  const tour = page.getByRole('dialog');
  await expect(tour).toContainText('Welcome to your workspace');
  await tour.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(tour).toContainText('Make something new');
  await tour.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(tour).toHaveCount(0);
});

test('pins standalone CDN assets to the core package version', async ({ page }) => {
  await page.goto('./getting-started/vanilla');
  const example = page.locator('div.language-html').filter({ hasText: 'cdn.jsdelivr.net' });
  const cdn = `https://cdn.jsdelivr.net/npm/@formriff/onboarding@${version}/dist`;
  await expect(example).toContainText(`${cdn}/styles.css`);
  await expect(example).toContainText(`${cdn}/cdn.global.js`);
});

test('keeps the consumer guide free of maintainer commands in both themes', async ({ page }) => {
  await page.goto('./getting-started/');
  await expect(page.locator('main')).not.toContainText('pnpm docs:dev');
  await expect(page.locator('main')).not.toContainText('pnpm --filter');
  await expect(page.getByRole('link', { name: 'Publishing', exact: true })).toHaveCount(0);
  for (const theme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle('dark', dark),
      theme === 'dark',
    );
    const icon = page.getByRole('link', { name: 'React quickstart', exact: true }).locator('svg');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveCSS('color', 'rgb(97, 218, 251)');
  }
});

test('finds and opens a guide with local search', async ({ page }) => {
  await page.goto('./getting-started/');
  await page.locator('.VPNavBarSearch button').click();
  const search = page.locator('.VPLocalSearchBox');
  await expect(search).toBeVisible();
  await search.locator('input').first().fill('Resume or replay');
  await search.locator('a').filter({ hasText: 'Resume or replay' }).first().click();
  await expect(page).toHaveURL(/\/recipes#resume-or-replay$/);
  await expect(page.getByRole('heading', { name: /^Resume or replay/ })).toBeVisible();
});

test('runs the default renderer in the hero and positions it for each step', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  const preview = page.getByRole('region', { name: 'Interactive workspace tour' });
  const start = preview.getByRole('button', { name: 'Start tour' });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCount(0);
  await start.click();
  await expect(dialog).toContainText('Create a project');
  await expect(dialog).toHaveClass('onboarding-popover');
  await expect(dialog.locator('.onboarding-arrow')).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.style.left)).not.toBe('');
  const first = await dialog.boundingBox();
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog).toContainText('Track your progress');
  await expect.poll(async () => (await dialog.boundingBox())!.x).toBeLessThan(first!.x);
  await dialog.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(dialog).toContainText('Create a project');
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog).toContainText('Find help anytime');
  await page.screenshot({ path: testInfo.outputPath('hero-desktop.png') });
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toHaveCount(0);
  const replay = preview.getByRole('button', { name: 'Replay tour' });
  await expect(replay).toBeFocused();
  await replay.click();
  await expect(dialog).toContainText('Create a project');
  await dialog.getByRole('button', { name: 'Skip' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(replay).toBeFocused();
});

test('keeps the real hero tour within a mobile viewport', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Start tour' }).click();
  const dialog = page.getByRole('dialog');

  for (const title of ['Create a project', 'Track your progress', 'Find help anytime']) {
    await expect(dialog).toContainText(title);
    await expect(async () => {
      const box = (await dialog.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(391);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(845);
    }).toPass();
    if (title === 'Create a project')
      await page.screenshot({ path: testInfo.outputPath('hero-mobile.png') });
    await dialog.getByRole('button', { name: /^(Next|Done)$/ }).click();
  }
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Replay tour' })).toBeFocused();
});

test('links the Next.js quickstart to a complete, maintained router example', async ({ page }) => {
  await page.goto('./getting-started/nextjs');
  await page.getByRole('link', { name: 'complete Next.js routing example', exact: true }).click();
  await expect(page.locator('#next-js-app-router')).toBeVisible();
  await expect(page.locator('div.language-tsx').last()).toContainText('export function Providers');
  await expect(page.locator('div.language-tsx').last()).toContainText('currentPath.current = path');
});

test('runs a themed tour and advances on an actual application event', async ({ page }) => {
  await page.goto('./playground');
  await page.getByRole('button', { name: 'Ocean', exact: true }).click();
  await page.getByRole('button', { name: 'Start the demo', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Step 1 of 3');
  await expect(dialog).toHaveCSS('background-color', 'rgb(245, 255, 255)');
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog).toContainText('Step 2 of 3');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(dialog).toContainText('Step 3 of 3');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText('Tour completed. Ready to make it yours?', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replay demo', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Replay demo', exact: true }).click();
  await expect(dialog).toContainText('Step 1 of 3');
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});

test('keeps the mobile demo in view and cleans it up on client navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('./playground');
  await page.getByRole('button', { name: 'Midnight', exact: true }).click();
  await page.getByRole('button', { name: 'Start the demo', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(async () => {
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
    expect(box!.y + box!.height).toBeLessThanOrEqual(781);
  }).toPass();
  await page.getByRole('link', { name: 'React quickstart', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('React: your first tour');
  await expect(page.locator('[data-onboarding-kit]')).toHaveCount(0);
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-onboarding-kit]')).toHaveCount(0);
});

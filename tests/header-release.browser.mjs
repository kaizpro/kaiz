// Production build, disposable loopback Auth and an existing seeded learner.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const site = new URL(process.env.KAIZ_LEARNING_URL ?? 'http://127.0.0.1:3106');
const auth = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [site, auth]) assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));
const { KAIZ_TEST_EMAIL: email, KAIZ_TEST_PASSWORD: password } = process.env;
assert.ok(email && password, 'Provide a disposable learner with saved Beginner progress');
const { chromium } = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const output = process.env.KAIZ_SCREENSHOTS ?? 'work/header-release';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.KAIZ_CHROMIUM
  ? { executablePath: process.env.KAIZ_CHROMIUM } : { channel: 'chrome' });
const errors = [];
const source = '/problems/sources/source-a-problem-20';
const primaryDestinations = ['Learn', 'Roadmaps', 'Practice', 'Olympiads', 'Community'];
const otherDestinations = ['Leaderboards', 'Personal AI Strategist'];
let cases = 0;

async function setLayout(page, width, scale) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(async size => {
    document.documentElement.style.fontSize = size + '%';
    await document.fonts.ready;
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, scale);
}

async function checkTiming(page, theme) {
  // Delay only the browser's verification. Server-side progress still renders
  // using the real cookie and the ordinary local application path.
  let finish;
  const gate = new Promise(resolve => { finish = resolve; });
  const userEndpoint = auth.origin + '/auth/v1/user';
  const holdVerification = async route => { await gate; await route.continue(); };
  await page.route(userEndpoint, holdVerification);
  try {
    await page.goto(site.origin + '/auth/login?next=/roadmaps');
    const header = page.getByRole('banner');
    await header.getByRole('link', { name: 'Sign in', exact: true }).waitFor();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('link', { name: 'Continue Beginner roadmap' }).waitFor();
    await header.getByRole('link', { name: 'Account', exact: true }).waitFor();
    assert.equal(await header.getByRole('link', { name: 'Sign in', exact: true }).count(), 0);
    await page.screenshot({ path: join(output, `roadmaps-verifying-1440-${theme}.png`) });
    finish();
    await header.getByRole('link', { name: 'My learning', exact: true }).waitFor();
    await header.getByRole('link', { name: 'Profile', exact: true }).waitFor();
    assert.equal(await header.getByRole('link', { name: 'Sign in', exact: true }).count(), 0);
    await page.screenshot({ path: join(output, `roadmaps-progress-1440-${theme}.png`) });
  } finally {
    finish();
    await page.unroute(userEndpoint, holdVerification);
  }
}

async function checkRoadmaps(page, width, theme, signedIn) {
  const header = page.getByRole('banner');
  const menu = header.getByLabel('More navigation');
  const compact = width === 390;
  const nav = header.getByRole('navigation', { name: compact ? 'More destinations' : 'Primary navigation' });
  await page.setViewportSize({ width, height: 900 });
  await page.goto(site.origin + '/learn');
  if (compact) await menu.press('Enter');
  assert.deepEqual(await nav.locator('[aria-current="page"]').allTextContents(), ['Learn']);
  await nav.getByRole('link', { name: 'Roadmaps', exact: true }).press('Enter');
  await page.waitForURL(site.origin + '/roadmaps');

  for (const [path, heading] of [
    ['/roadmaps', 'AI Olympiad Roadmaps'],
    ['/roadmaps/foundation', 'Foundation AI Olympiad Roadmap'],
    ['/roadmaps/foundation/lessons/v2%3Apython-basics', 'Write and trace short programs'],
    ['/start', 'AI Olympiad Roadmaps'],
    ['/start/foundation', 'Foundation AI Olympiad Roadmap'],
  ]) {
    if (path !== '/roadmaps') await page.goto(site.origin + path);
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor();
    if (compact) await menu.press('Enter');
    assert.deepEqual(await nav.locator('[aria-current="page"]').allTextContents(), ['Roadmaps'], path);
    assert.equal(await header.getByRole('link', { name: 'Roadmaps', exact: true }).count(), 1, path);
    if (path === '/roadmaps' && !signedIn) {
      await page.evaluate(() => document.fonts.ready);
      if (!compact) await page.locator('main img[src="/platform/learning.webp"]').evaluate(img => img.decode());
      await page.screenshot({ path: join(output, `primary-roadmaps-${width}-${theme}.png`) });
    }
    if (compact) await menu.press('Escape');
  }
}

try {
  for (const theme of ['light', 'dark']) for (const signedIn of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    await context.addInitScript(value => localStorage.setItem('theme', value), theme);
    await context.route('**/*', route => [site.origin, auth.origin].includes(new URL(route.request().url()).origin)
      ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(String(error)));
    const header = page.getByRole('banner');
    const menu = header.getByLabel('More navigation');
    const navigation = header.getByRole('navigation', { name: 'More destinations' });
    if (signedIn) {
      await checkTiming(page, theme);
      await page.goto(site.origin + '/dashboard');
      await page.getByRole('region', { name: 'Overall learning progress' }).waitFor();
      await setLayout(page, 390, 100);
      await menu.press('Enter');
      await header.getByRole('link', { name: 'My learning', exact: true }).waitFor();
      await page.screenshot({ path: join(output, `my-learning-390-${theme}-menu.png`) });
      await menu.press('Escape');
      await page.screenshot({ path: join(output, `my-learning-390-${theme}.png`) });
      await setLayout(page, 1440, 100);
      const xp = page.getByText('How Learning XP works', { exact: true });
      await xp.press('Enter');
      await page.getByText('Each completed unit earns 10 Learning XP once', { exact: false }).waitFor();
      await page.screenshot({ path: join(output, `dashboard-xp-1440-${theme}.png`) });
    }
    for (const width of [390, 1440]) await checkRoadmaps(page, width, theme, signedIn);
    await page.goto(site.origin + source);
    for (const scale of [100, 200]) for (const width of [320, 390, 768, 1440, 1024 * scale / 100, 1024 * scale / 100 + 1]) {
      await setLayout(page, width, scale);
      const compact = width <= 1024 * scale / 100;
      const label = `source-collection-${width}-${theme}-${scale}text-${signedIn ? 'member' : 'guest'}`;
      const primary = header.getByRole('navigation', { name: 'Primary navigation' });
      assert.equal(await primary.isVisible(), !compact, label);
      if (compact) assert.equal(await header.getByRole('link', { name: signedIn ? 'My learning' : 'Sign in', exact: true }).count(), 0, label);
      else {
        await header.getByRole('link', { name: signedIn ? 'My learning' : 'Sign in', exact: true }).waitFor();
        if (signedIn) await header.getByRole('link', { name: 'Profile', exact: true }).waitFor();
        assert.deepEqual(await primary.getByRole('link').allTextContents(), primaryDestinations, label);
        assert.deepEqual(await primary.locator('[aria-current="page"]').allTextContents(), ['Practice'], label);
      }
      const dimensions = await header.evaluate(banner => {
        const brand = banner.querySelector('.atlas-brand');
        const bar = banner.querySelector('.atlas-bar').getBoundingClientRect();
        const word = [...brand.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.includes('KAIZ'));
        const range = document.createRange();
        range.selectNodeContents(word);
        const rects = [...range.getClientRects()].filter(rect => rect.width > 0);
        const tools = banner.querySelector('.atlas-tools').getBoundingClientRect();
        const nav = banner.querySelector('.atlas-primary');
        const primary = nav.getBoundingClientRect();
        const singleLineLinks = [...nav.querySelectorAll('a')].every(link => {
          range.selectNodeContents(link);
          return range.getClientRects().length === 1;
        });
        return { lines: rects.length, wordRight: rects.at(-1)?.right, toolsLeft: tools.left, height: bar.height,
          toolsRight: tools.right, barRight: bar.right, brandRight: brand.getBoundingClientRect().right,
          primaryLeft: primary.left, primaryRight: primary.right, singleLineLinks,
          bottom: bar.bottom, headingTop: document.querySelector('main h1').getBoundingClientRect().top,
          scroll: document.documentElement.scrollWidth, viewport: innerWidth };
      });
      assert.equal(dimensions.lines, 1, label);
      assert.ok(dimensions.wordRight <= dimensions.toolsLeft, label);
      assert.ok(dimensions.height <= Math.max(100, 84 * scale / 100 + 1) && dimensions.headingTop >= dimensions.bottom, JSON.stringify({ label, ...dimensions }));
      assert.ok(dimensions.scroll <= dimensions.viewport + 1, label);
      assert.ok(dimensions.toolsRight <= dimensions.barRight + 1, JSON.stringify({ label, ...dimensions }));
      if (!compact) {
        assert.ok(dimensions.singleLineLinks, label);
        assert.ok(dimensions.brandRight <= dimensions.primaryLeft && dimensions.primaryRight <= dimensions.toolsLeft, JSON.stringify({ label, ...dimensions }));
      }
      await page.screenshot({ path: join(output, label + '.png') });

      await menu.press('Enter');
      const destinations = compact ? [...primaryDestinations, ...otherDestinations] : otherDestinations;
      assert.deepEqual(await navigation.getByRole('link').allTextContents(), destinations, label);
      if (compact) {
        assert.equal(await navigation.getByRole('link', { name: 'Practice' }).getAttribute('aria-current'), 'page');
        await header.getByRole('link', { name: signedIn ? 'My learning' : 'Sign in', exact: true }).waitFor();
        if (signedIn) {
          await header.getByRole('link', { name: 'Profile', exact: true }).waitFor();
          await header.getByRole('button', { name: 'Sign out', exact: true }).waitFor();
        }
      }
      const panel = page.locator('.atlas-menu-panel');
      const panelBox = await panel.boundingBox();
      assert.ok(panelBox.x >= 0 && panelBox.x + panelBox.width <= width + 1 && panelBox.y >= dimensions.bottom - 1 && panelBox.y + panelBox.height <= 900, label);
      await page.screenshot({ path: join(output, label + '-menu.png') });
      const last = compact
        ? signedIn ? header.getByRole('button', { name: 'Sign out', exact: true }) : header.getByRole('link', { name: 'Sign in', exact: true })
        : navigation.getByRole('link', { name: 'Personal AI Strategist', exact: true });
      await last.focus();
      const lastBox = await last.boundingBox();
      assert.ok(lastBox.y >= panelBox.y - 1 && lastBox.y + lastBox.height <= 900);
      await last.press('Escape');
      assert.ok(await menu.evaluate(node => document.activeElement === node && !node.parentElement.open));
      cases++;
    }

    await setLayout(page, 320, 200);
    await menu.press('Enter');
    await navigation.getByRole('link', { name: 'Practice', exact: true }).press('Enter');
    await page.waitForURL(site.origin + '/problems');
    await page.getByRole('heading', { name: 'Problems', exact: true }).waitFor();
    if (!signedIn) {
      await setLayout(page, 1440, 100);
      await page.locator('#practice-sources article').first().waitFor();
      await page.screenshot({ path: join(output, `problems-1440-${theme}.png`) });
    }
    const filters = page.getByRole('form', { name: 'Archive filters' });
    await filters.getByRole('combobox', { name: 'Source', exact: true }).selectOption('Kaggle');
    await filters.getByRole('button', { name: 'Apply filters' }).click();
    await page.waitForURL(url => url.searchParams.get('source') === 'Kaggle');
    await page.getByRole('heading', { name: '21 results', exact: true }).waitFor();
    const opposite = theme === 'light' ? 'dark' : 'light';
    await header.getByRole('button', { name: 'Toggle color theme' }).press('Enter');
    await page.waitForFunction(value => document.documentElement.classList.contains(value), opposite);
    if (signedIn) {
      await menu.press('Enter');
      await header.getByRole('button', { name: 'Sign out', exact: true }).press('Enter');
      await page.waitForURL(site.origin + '/');
      await menu.press('Enter');
      await header.getByRole('link', { name: 'Sign in', exact: true }).waitFor();
      assert.equal(await header.getByRole('link', { name: 'My learning', exact: true }).count(), 0);
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(`PASS ${cases} header cases, delayed Auth, menu focus and scroll, theme switching, archive filter and sign-out`);
} finally {
  await browser.close();
}

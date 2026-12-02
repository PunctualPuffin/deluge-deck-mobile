// Capture the README screenshots from the in-memory demo Deluge (fictional
// torrents only). Start it first with `npm run demo` after `npm run build`, then
// run `npm run screenshots`. Uses the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.DECK_PREVIEW_URL || 'http://127.0.0.1:8118';
const out = process.env.SCREENSHOT_DIR || 'docs/screenshots';
const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome', headless: true },
);

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  // Let favicons, the speed chart and enter transitions finish.
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);
}
async function shot(page, name) {
  await settle(page);
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(`${out}/${name}.png`);
}
async function open(context) {
  const page = await context.newPage();
  await page.goto(origin);
  await page.getByText('Sintel', { exact: false }).first().waitFor();
  return page;
}
const addUrl = 'https://webtorrent.io/torrents/sintel.torrent';
async function fillUrl(page) {
  const field = page.getByLabel(/Torrent URL/i).first();
  await field.fill(addUrl);
  await field.evaluate((input) => { input.blur(); input.scrollLeft = 0; });
}

try {
  const phone = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent: iphone,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  let page = await open(phone);
  await shot(page, 'phone-library');

  await page.locator('.mobile-fab').click();
  await page.getByRole('dialog').waitFor();
  await fillUrl(page);
  await shot(page, 'phone-add');
  await page.close();

  page = await open(phone);
  await page.getByRole('button', { name: /Open details for Sintel/ }).click();
  await page.locator('.detail-drawer').waitFor();
  await shot(page, 'phone-details');
  await page.close();

  // Long-press a row with a real touch, then tap a second one.
  page = await open(phone);
  const touch = await phone.newCDPSession(page);
  const held = await page.getByRole('button', { name: /Open details for Sintel/ }).boundingBox();
  const finger = { x: held.x + held.width / 2, y: held.y + held.height / 2 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await page.waitForTimeout(700);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.locator('.bulk-bar').waitFor();
  await page.getByRole('button', { name: /Select Ambient Worlds/ }).tap();
  await page.locator('.mobile-transfer.selected').nth(1).waitFor();
  await shot(page, 'phone-select');
  await phone.close();

  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  await desktop.addInitScript(() => {
    localStorage.setItem('deck-darkhand-layout', JSON.stringify({ details: 'bottom', collapsed: false }));
  });
  // With no torrent open, the details pane shows the session stats.
  page = await open(desktop);
  await page.locator('.dh-session-pane').waitFor();
  await shot(page, 'desktop-library');

  await page.locator('tbody tr', { hasText: 'Sintel' }).locator('.torrent-open').click();
  await page.locator('.detail-drawer[aria-label="Torrent details"]').waitFor();
  await page.getByRole('tab', { name: 'files' }).click();
  await page.locator('.files-table').waitFor();
  await shot(page, 'desktop-details');
  await page.close();

  // Right-click a torrent for its menu.
  page = await open(desktop);
  const rowBox = await page.locator('tbody tr', { hasText: 'Sintel' }).boundingBox();
  await page.mouse.click(rowBox.x + rowBox.width * 0.42, rowBox.y + rowBox.height / 2, { button: 'right' });
  await page.locator('.context-menu').waitFor();
  await shot(page, 'desktop-menu');
  await page.close();

  page = await open(desktop);
  await page.locator('button[aria-label="Add torrent"]:visible').first().click();
  await page.getByRole('dialog').waitFor();
  await fillUrl(page);
  await shot(page, 'desktop-add');
  await desktop.close();
} finally {
  await browser.close();
}

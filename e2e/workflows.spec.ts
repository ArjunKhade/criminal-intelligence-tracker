import { test, expect, Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
async function login(p: Page, role = 'SP / DCP') {
  await p.goto('/login');
  await p.getByText(role, { exact: true }).click();
  await p.getByRole('button', { name: 'AUTHENTICATE' }).click();
  await expect(p).toHaveURL(/dashboard/);
}
async function logout(p: Page) {
  await p.getByLabel('Officer profile').click();
  await p.getByText('Log out').click();
  await expect(p).toHaveURL(/login/);
}
for (const mobile of [false, true])
  for (const dark of [false, true]) {
    test(
      (mobile ? 'mobile' : 'desktop') + ' ' + (dark ? 'dark' : 'light'),
      async ({ page: p }, info) => {
        const errors: string[] = [];
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
          if (m.type() === 'error' && !m.text().includes('resource')) errors.push(m.text());
        });
        await p.setViewportSize(
          mobile ? { width: 375, height: 700 } : { width: 1366, height: 900 },
        );
        await p.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
        async function snap(name: string) {
          await p.waitForTimeout(350);
          await p.screenshot({ path: info.outputPath(name + '.png'), fullPage: name === 'login' });
          expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
            p.viewportSize()!.width,
          );
        }
        await p.goto('/');
        await expect(p.getByText(/Select a demo role/)).toBeVisible();
        await expect(p.locator('body')).toHaveClass(dark ? 'theme-dark' : 'theme-light');
        await snap('login');
        await login(p);
        await expect(p.locator('map-view')).toBeVisible();
        await snap('dashboard');
        await p.goto('/criminals');
        const row = p.locator(mobile ? '.card' : 'tbody tr').first();
        await expect(row).toBeVisible();
        if (mobile) {
          await expect(p.locator('mat-paginator')).toHaveCount(0);
          expect(await row.locator('.actions .icon').count()).toBe(5);
          expect(
            await row
              .locator('.who a,.who small')
              .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth)),
          ).toBeTruthy();
        }
        await snap('registry');
        await row.getByTitle('Log Next Sighting').click();
        const dialog = p.getByRole('dialog');
        await dialog
          .getByRole('combobox', { name: /Source/ })
          .selectOption({ label: 'IPDR / Cyber' });
        await dialog.getByLabel('Activity').fill('Synthetic checkpoint test');
        await dialog.getByRole('button', { name: 'Log sighting' }).click();
        await expect(dialog.getByRole('alert')).toContainText('Legal');
        await dialog.getByLabel('Legal authorization').fill('AUTH-SYN-5');
        await snap('location');
        await dialog.getByRole('button', { name: 'Log sighting' }).click();
        await expect(dialog).toHaveCount(0);
        await row.getByTitle('Link Gang Associate').click();
        await dialog.getByRole('combobox', { name: /^Subject/ }).selectOption({ index: 1 });
        await snap('link');
        await dialog.getByRole('button', { name: 'Link associate' }).click();
        await expect(dialog).toHaveCount(0);
        await p.getByLabel('Compare BLUE KITE').check();
        await p.getByLabel('Compare IRON FOX').check();
        await p.getByText('Compare on Tactical Map (2)').click();
        await expect(p.getByText(/Intersections \([1-9]/)).toBeVisible();
        await snap('map');
        await p.getByTitle('Play', { exact: true }).click();
        await expect(p.getByTitle('Pause', { exact: true })).toBeVisible();
        await p.getByTitle('Stop', { exact: true }).click();
        await p.getByText(/Intersections \(/).click();
        await expect(dialog.getByText('Locate meeting').first()).toBeVisible();
        await dialog.getByText('Close').click();
        await p.goto('/criminals/HS-SYN-0001');
        await expect(p.getByText('Synthetic checkpoint test')).toBeVisible();
        await expect(p.getByRole('link', { name: /IRON FOX/ })).toBeVisible();
        await snap('dossier');
        const download = p.waitForEvent('download');
        await p.getByText('Export PDF').click();
        const bytes = await readFile(await (await download).path());
        expect(bytes.toString('ascii', 0, 4)).toBe('%PDF');
        expect(bytes.length).toBeGreaterThan(1500);
        await p.goto('/criminals/HS-SYN-0002');
        await expect(p.getByRole('link', { name: /BLUE KITE/ })).toBeVisible();
        expect(errors).toEqual([]);
      },
    );
  }
test('registration, evidence, diary and a bail-zone alert', async ({ page: p }) => {
  await login(p, 'SHO / PI');
  await p.goto('/criminals');
  await p.getByText('Register subject').click();
  const dialog = p.getByRole('dialog');
  for (const [label, value] of [
    ['Alias', 'Green Sun'],
    ['Full name', 'Nivi Yalen'],
    ['Section', '303'],
    ['City', 'Mumbai'],
    ['District', 'Mumbai'],
    ['Latitude', '19.08'],
    ['Longitude', '72.88'],
    ['Activity', 'Synthetic departure'],
  ]) {
    await dialog
      .getByRole('textbox', { name: new RegExp('^' + label + ' \\*') })
      .or(dialog.getByRole('spinbutton', { name: new RegExp('^' + label) }))
      .first()
      .fill(value);
  }
  await dialog.getByText('Save dossier').click();
  await expect(p.getByText('GREEN SUN')).toBeVisible();
  await p.getByText('IRON FOX', { exact: true }).click();
  await p.getByText('Log next sighting').click();
  await dialog.getByLabel('Activity').fill('Training zone scan');
  await dialog.getByText('Log sighting', { exact: true }).click();
  await p.getByLabel('Alerts', { exact: true }).click();
  await expect(p.getByText(/Hyderabad bail exclusion/).first()).toBeVisible();
  await p.keyboard.press('Escape');
  await p.getByLabel('Diary entry').fill('Training review');
  await p.getByText('Add remark').click();
  await expect(p.getByText('Training review', { exact: true })).toBeVisible();
  await p.getByText('Upload', { exact: true }).click();
  const file = { name: 'evidence.txt', mimeType: 'text/plain', buffer: Buffer.from('abc') };
  await dialog.locator('input[type=file]').setInputFiles(file);
  await dialog.getByLabel('Seizure memo').fill('SYN-MEMO');
  await dialog.getByText('Hash and register').click();
  await expect(p.getByText('evidence.txt', { exact: true })).toBeVisible();
  await p.getByText('Verify', { exact: true }).first().click();
  await dialog.locator('input[type=file]').setInputFiles(file);
  await dialog.getByText('Verify SHA-256').click();
  await expect(p.getByText('SHA-256 matches')).toBeVisible();
});
test('data export formats and role-filtered links', async ({ page: p }) => {
  await login(p);
  await p.goto('/map?targetIds=HS-SYN-0001');
  for (const format of ['CSV', 'GeoJSON']) {
    await p.getByText('Export', { exact: true }).click();
    const wait = p.waitForEvent('download');
    await p.getByRole('menuitem', { name: format }).click();
    const text = await readFile(await (await wait).path(), 'utf8');
    if (format === 'CSV') expect(text).toContain('SYN-102');
    else expect(JSON.parse(text).features).toHaveLength(7);
  }
  await logout(p);
  await login(p, 'Beat Constable');
  await p.goto('/map?targetIds=HS-SYN-0001,HS-SYN-0002');
  await expect(p.locator('map-view')).toBeVisible();
  await expect(p.getByText('IRON FOX')).toHaveCount(0);
  await expect(p.getByText('Export', { exact: true })).toHaveCount(0);
});
test('approvals, restrictions and chain verification', async ({ page: p }) => {
  await login(p, 'Super Admin');
  await p.goto('/criminals/HS-SYN-0004');
  await p.getByLabel('Justification').fill('Synthetic review');
  await p.getByRole('button', { name: 'Continue' }).click();
  await expect(p.getByText('NIGHT OWL', { exact: false })).toBeVisible();
  await p.goto('/approvals');
  await expect(
    p
      .locator('article')
      .filter({ hasText: 'DELETE EVIDENCE' })
      .getByText('Approve', { exact: true }),
  ).toHaveCount(0);
  await logout(p);
  await login(p, 'SHO / PI');
  await p.goto('/approvals');
  await p
    .locator('article')
    .filter({ hasText: 'STATUS OVERRIDE' })
    .getByText('Approve', { exact: true })
    .click();
  await p.getByLabel('Decision notes').fill('Independent check');
  await p.getByRole('dialog').getByText('Approve', { exact: true }).click();
  await expect(p.getByText('APPROVED', { exact: true })).toBeVisible();
  await p.goto('/audit-log');
  await expect(p).toHaveURL(/dashboard/);
  await logout(p);
  await login(p, 'Auditor');
  await p.goto('/audit-log');
  await expect(p.getByText('Chain verified')).toBeVisible();
  await p.goto('/admin/users');
  await expect(p).toHaveURL(/dashboard/);
  await p.goto('/criminals/HS-SYN-0003');
  await expect(p.getByText(/outside your current posting/)).toBeVisible();
});
test('drawing, overlays, analytics and governance routes', async ({ page: p }) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('resource')) errors.push(m.text());
  });
  await login(p, 'Super Admin');
  await p.goto('/map');
  await p.getByText('Layers', { exact: true }).click();
  for (const layer of ['Ant path', 'Heatmap', 'Clusters', 'Estimate']) {
    await p.getByLabel(layer, { exact: true }).check();
    await p.waitForTimeout(200);
  }
  await p.keyboard.press('Escape');
  await p.goto('/geofences');
  await expect(p.locator('.leaflet-draw-draw-polygon')).toBeVisible();
  await p.getByRole('button', { name: 'Create zone' }).click();
  await p.getByLabel('Zone name').fill('Demo zone');
  await p.getByText('Save zone').click();
  await expect(p.getByText('Demo zone')).toBeVisible();
  await p.goto('/analytics');
  await expect(p.locator('canvas').first()).toBeVisible();
  await p.goto('/cases');
  await expect(p.locator('article')).toHaveCount(8);
  await p.goto('/alerts');
  await expect(p.getByRole('heading', { level: 1, name: /Alerts center/ })).toBeVisible();
  await p.goto('/admin/users');
  await expect(p.locator('article')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('dashboard scope, saved subjects, filters and command search', async ({ page: p }) => {
  await login(p);
  await p.getByRole('button', { name: 'Save BLUE KITE' }).click();
  await p.getByRole('button', { name: 'Saved (1)' }).click();
  await expect(p.locator('.subject')).toHaveCount(1);
  await p.getByText('7D', { exact: true }).click();
  await p.getByRole('button', { name: 'Heatmap' }).click();
  await expect(p.locator('.leaflet-heatmap-layer')).toHaveCount(1);
  await p.getByRole('button', { name: 'Routes', exact: true }).click();
  await expect(p.locator('map-view .pin')).toHaveCount(4);
  await p.getByRole('button', { name: 'View Sightings · 7 days' }).click();
  await expect(p.getByRole('dialog').locator('article')).toHaveCount(4);
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Critical', exact: true }).click();
  await expect(p.locator('alert-list article')).toHaveCount(1);
  await p.getByTitle('Pause simulated alerts').click();
  await expect(p.getByText('Demo feed paused', { exact: false })).toBeVisible();
  await p.keyboard.press('Control+k');
  const search = p.getByRole('combobox', { name: 'Search workspace' });
  await search.fill('night owl');
  await expect(p.getByText('No matching records in this posting')).toBeVisible();
  await search.fill('blue kite');
  await search.press('Enter');
  await expect(p).toHaveURL(/criminals\/HS-SYN-0001/);
  await expect(p.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  await logout(p);
  await login(p, 'Auditor');
  await expect(p.getByRole('button', { name: 'Saved (0)' })).toBeVisible();
  await logout(p);
  await login(p);
  await expect(p.getByRole('button', { name: 'Saved (1)' })).toBeVisible();
});
test('role portraits, scoped sightings, personal flags and exact replay position', async ({
  page: p,
}) => {
  await p.goto('/login');
  await expect(p.locator('.roles officer-avatar')).toHaveCount(6);
  const positions = await p
    .locator('.roles officer-avatar')
    .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundPosition));
  expect(new Set(positions).size).toBe(6);
  expect((await p.request.get('/officers.jpg')).ok()).toBeTruthy();
  await login(p);
  await expect(p.locator('.avatar officer-avatar')).toHaveCSS('background-position', positions[1]);
  await p.getByRole('link', { name: 'Review sightings' }).click();
  const cells = p.locator('.matrix tbody');
  await expect(cells.locator('tr')).toHaveCount(5);
  await expect(cells).not.toContainText('NIGHT OWL');
  await p.getByRole('button', { name: /Gaps/ }).click();
  await expect(p.locator('.gap').first()).toBeVisible();
  await p.getByRole('button', { name: /Confidence </ }).click();
  await cells.getByRole('button', { name: 'BLUE KITE', exact: true }).click();
  await expect(p.locator('.records article')).toHaveCount(1);
  await p.getByTitle('Flag for follow-up').click();
  await p.reload();
  await p.getByRole('button', { name: /Flagged/ }).click();
  await expect(p.locator('.records article')).toHaveCount(1);
  await expect(p.locator('.records article')).toContainText('Panaji');
  await p.getByRole('link', { name: 'Show on map' }).click();
  await expect(p.locator('.reading')).toContainText('6 / 6');
  await expect(p.locator('.nt-popup')).toContainText('BLUE KITE');
  const tabs = p.locator('.side .tabs');
  expect(await tabs.evaluate((el) => el.clientHeight)).toBeGreaterThan(30);
  await p.goBack();
  await expect(p.getByRole('button', { name: /Flagged/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.locator('.records article')).toHaveCount(1);
  await logout(p);
  await login(p, 'Beat Constable');
  await expect(p.locator('.avatar officer-avatar')).toHaveCSS('background-position', positions[4]);
  await p.goto('/sightings');
  await expect(cells.locator('tr')).toHaveCount(1);
  await p.getByRole('button', { name: /Flagged/ }).click();
  await expect(p.locator('.records article')).toHaveCount(0);
  await p.goto('/map?targetIds=HS-SYN-0002&pointId=HS-SYN-0002-5');
  await expect(p.getByText('No authorized routes selected')).toBeVisible();
});

test('sighting grid narrows by saved subject, period and date on mobile', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 780 });
  await login(p);
  await p.getByRole('button', { name: 'Save BLUE KITE' }).click();
  await p.getByRole('button', { name: 'Saved (1)' }).click();
  await p.getByText('7D', { exact: true }).click();
  await p.getByRole('link', { name: 'Review sightings' }).click();
  await expect(p.locator('.matrix tbody tr')).toHaveCount(1);
  await expect(p.locator('.matrix td')).toHaveCount(7);
  await p.getByLabel('Source', { exact: true }).selectOption('Hotel / Lodge (Form C)');
  await expect(p.locator('.records article')).toHaveCount(1);
  await expect(p.locator('.report')).toContainText('Hotel / Lodge');
  const cell = p.locator('.matrix td button').first();
  const n = Number(await cell.innerText());
  await cell.click();
  await expect(p.locator('.records article')).toHaveCount(n);
  await p.getByRole('button', { name: 'Previous period' }).click();
  await expect(p.getByRole('button', { name: 'Next period' })).toBeEnabled();
  await p.getByRole('button', { name: 'Language' }).click();
  await expect(p.locator('h1')).toHaveText('लोकेशन समीक्षा');
  await expect(p).toHaveTitle(/NetraTrack/);
  expect(
    await p.locator('mat-sidenav-content').evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test('animations stay active without a toggle and replay controls work on a phone', async ({
  page: p,
}) => {
  await p.addInitScript(() => localStorage.setItem('netra.pauseMotion', 'true'));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('/login');
  const toggle = p.getByRole('button', { name: /Pause animations|Enable animations/ });
  await expect(p.locator('.beam')).toHaveCSS('animation-play-state', 'running');
  await expect(p.locator('.beam')).not.toHaveCSS('animation-name', 'none');
  await expect(toggle).toHaveCount(0);
  await p.setViewportSize({ width: 375, height: 700 });
  await login(p);
  await p.getByLabel('Officer profile').click();
  await expect(p.getByText('Log out')).toBeVisible();
  await expect(toggle).toHaveCount(0);
  await p.keyboard.press('Escape');
  await expect(p.locator('alert-list .beacon')).not.toHaveCSS('animation-name', 'none');
  await p.getByRole('link', { name: 'Open routes' }).click();
  await expect(p.locator('.reading')).toContainText('1 / 6');
  await p.getByTitle('Next sighting').click();
  await expect(p.locator('.reading')).toContainText('2 / 6');
  await p.getByTitle('Follow replay').click();
  await expect(p.getByTitle('Follow replay')).toHaveAttribute('aria-pressed', 'true');
  await p.getByTitle('Previous sighting').click();
  await expect(p.locator('.reading')).toContainText('1 / 6');
  await p.getByTitle('Stop', { exact: true }).click();
  await expect(p.getByTitle('Follow replay')).toHaveAttribute('aria-pressed', 'false');
  expect(
    await p.locator('mat-sidenav-content').evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test('Hindi persists on mobile and switches back without resetting dashboard filters', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 750 });
  await p.goto('/login');
  await p.getByRole('button', { name: 'Language' }).click();
  await expect(p.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(p.getByRole('heading', { name: 'अधिकारी लॉगिन' })).toBeVisible();
  await p.getByRole('button', { name: 'प्रमाणित करें' }).click();
  await expect(p.getByRole('alert')).toHaveText('अपनी बैज आईडी और पासवर्ड दर्ज करें।');
  await p.getByRole('button', { name: 'एसपी / डीसीपी' }).click();
  await p.getByRole('button', { name: 'प्रमाणित करें' }).click();
  await expect(p.getByRole('heading', { name: 'कमांड सेंटर' })).toBeVisible();
  await p.reload();
  await expect(p.getByText('निगरानी में व्यक्ति', { exact: true })).toBeVisible();
  await p.getByRole('button', { name: '7 दिन', exact: true }).click();
  await expect(p.getByRole('heading', { name: 'लोकेशन · 7 दिन' })).toBeVisible();
  expect(
    await p.locator('mat-sidenav-content').evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await p.getByRole('button', { name: 'भाषा' }).click();
  await expect(p.getByRole('button', { name: '7D', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(p.getByRole('heading', { name: 'Command center' })).toBeVisible();
  await expect(p.locator('html')).toHaveAttribute('lang', 'en');
});

test('Hindi search, dialogs and filters keep their original record values', async ({ page: p }) => {
  await login(p);
  await p.getByRole('button', { name: 'Language' }).click();
  await expect(p.getByText('मुंबई अपराध शाखा', { exact: false }).first()).toBeVisible();
  await p.keyboard.press('Control+k');
  const search = p.getByRole('combobox', { name: 'कार्यस्थान में खोजें' });
  await search.fill('व्यक्ति रजिस्टर');
  await search.press('Enter');
  await expect(p).toHaveURL(/criminals$/);
  await expect(p.locator('mat-paginator')).toContainText('प्रति पृष्ठ रिकॉर्ड');
  await p.getByTitle('नई लोकेशन दर्ज करें').first().click();
  const dialog = p.getByRole('dialog');
  await dialog.getByRole('combobox', { name: /स्रोत/ }).selectOption({ label: 'आईपीडीआर / साइबर' });
  await expect(dialog.getByRole('combobox', { name: /स्रोत/ })).toHaveValue('IPDR / Cyber');
  await dialog.getByRole('button', { name: 'रद्द करें' }).click();
  await p.goto('/alerts');
  await p.getByLabel('सभी गंभीरता स्तर').selectOption({ label: 'अति गंभीर' });
  await expect(p.locator('.alert-card')).toHaveCount(1);
  await expect(p.locator('.alert-card')).toContainText('ज़मानत का उल्लंघन');
  await p.getByRole('button', { name: 'भाषा' }).click();
  await expect(p.getByLabel('All severities')).toHaveValue('CRITICAL');
  await expect(p.locator('.alert-card')).toHaveCount(1);
});

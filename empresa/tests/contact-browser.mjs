import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createPreviewServer } from '../preview-server.mjs';
import { contact, responsible } from '../config.mjs';

// Executa somente contra a prévia local. WhatsApp e Clipboard são substituídos,
// e nenhuma navegação ou requisição externa é permitida.
const output = new URL('../../qa/contact/', import.meta.url);
await mkdir(output, { recursive: true });
const receipt = {
  task: 'A91 commercial contact browser QA',
  startedAt: new Date().toISOString(), browser: 'Microsoft Edge headless',
  syntheticData: true, externalNetwork: 'blocked', whatsapp: 'window.open stub; no message sent',
  widths: [], pageErrors: [], consoleErrors: [], failedLocalRequests: [], blockedExternal: [],
};
const server = createPreviewServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
let failure;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const width of [390, 768, 1440]) {
    const height = width === 390 ? 844 : 1000;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const result = { width, height, checks: [], captures: [], events: [], blockedExternal: [] };
    receipt.widths.push(result);
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      const blocked = { width, method: route.request().method(), origin: url.origin, path: url.pathname };
      receipt.blockedExternal.push(blocked); result.blockedExternal.push(blocked);
      return route.abort('blockedbyclient');
    });
    await context.addInitScript(() => {
      window.__qa = { opened: [], events: [] };
      window.open = (url, target, features) => {
        window.__qa.opened.push({ url, target, features });
        return null;
      };
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async () => { throw new DOMException('Denied by local QA', 'NotAllowedError'); },
      } });
      document.addEventListener('a91:commercial-event', event => window.__qa.events.push(event.detail));
    });
    const page = await context.newPage();
    page.on('pageerror', error => receipt.pageErrors.push({ width, message: error.message }));
    page.on('console', message => {
      if (message.type() === 'error') receipt.consoleErrors.push({ width, text: message.text() });
    });
    page.on('response', response => {
      if (response.url().startsWith(origin) && response.status() >= 400) receipt.failedLocalRequests.push({ width, status: response.status(), path: new URL(response.url()).pathname });
    });
    async function check(name, work) {
      await work(); result.checks.push({ name, status: 'passed' });
    }
    async function capture(name) {
      const filename = `${width}-${name}.png`;
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.screenshot({ path: fileURLToPath(new URL(filename, output)), fullPage: false });
      result.captures.push(`qa/contact/${filename}`);
    }
    async function closeContact() {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('contactModal').open);
    }
    async function checkTrap(dialog) {
      const focusable = page.locator(`${dialog} button:visible, ${dialog} a[href]:visible, ${dialog} input:visible, ${dialog} select:visible, ${dialog} textarea:visible, ${dialog} [tabindex="0"]:visible`);
      const first = focusable.first(); const last = focusable.last();
      await last.focus(); await page.keyboard.press('Tab');
      assert.equal(await first.evaluate(element => element === document.activeElement), true);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await last.evaluate(element => element === document.activeElement), true);
    }

    await page.goto(origin + '/', { waitUntil: 'networkidle' });
    await page.locator('#eloLauncher').waitFor({ state: 'visible' });
    await check('home privacy, technical registration and three visible BTC references', async () => {
      assert.equal(responsible.name, '');
      assert.doesNotMatch(await page.locator('body').textContent(), /Ícaro Amaral/);
      assert.match(await page.locator('.commercial-person').textContent(), /CREA-BA 300016964BA/);
      const jsonLd = (await page.locator('script[type="application/ld+json"]').allTextContents()).join('\n');
      assert.doesNotMatch(jsonLd, /"@type"\s*:\s*"Person"/);
      const btcPrices = page.locator('.commercial-project-btc');
      assert.equal(await btcPrices.count(), 3);
      for (const price of await btcPrices.all()) {
        assert.equal(await price.isVisible(), true);
        assert.equal(await price.evaluate(element => element.closest('details')), null);
        assert.match(await price.textContent(), /≈ [\d.,]+ BTC/);
      }
    });
    await check('home contextual CTA and six labelled fields', async () => {
      const cta = page.locator('.commercial-hero [data-open-contact]');
      await cta.click();
      assert.equal(await page.locator('#contactModal').evaluate(element => element.open), true);
      assert.equal(await page.locator('#subject').inputValue(), 'geral');
      assert.equal(await page.locator('#name').evaluate(element => element === document.activeElement), true);
      assert.equal(await page.locator('#contactForm [name]').count(), 6);
      assert.equal(await page.locator('#contact').count(), 0);
      for (const id of ['name', 'city', 'subject', 'propertyType', 'message', 'deadline']) {
        assert.equal(await page.locator(`label[for="${id}"]`).count(), 1);
        await page.locator(`#${id}`).scrollIntoViewIfNeeded();
        const box = await page.locator(`#${id}`).boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, `${id} remains horizontally visible`);
      }
      assert.equal(await page.locator('#deadline').getAttribute('required'), null);
      assert.equal(await page.locator('#contactForm input[type=file]').count(), 0);
    });
    await check('required validation, retained data and first error focus', async () => {
      await page.locator('#name').fill('Pessoa QA Sintética');
      await page.locator('#message').fill('Revisão sintética de fissuras & infiltração na área comum.');
      await page.locator('#contactForm button[type=submit]').click();
      assert.equal(await page.locator('#city').getAttribute('aria-invalid'), 'true');
      assert.equal(await page.locator('#city').evaluate(element => element === document.activeElement), true);
      assert.equal(await page.locator('#name').inputValue(), 'Pessoa QA Sintética');
      assert.match(await page.locator('#message').inputValue(), /sintética/);
      assert.equal(await page.evaluate(() => window.__qa.opened.length), 0);
      await page.locator('#city').fill('Jequié');
      await page.locator('#propertyType').fill('Condomínio residencial');
      await page.locator('#contactForm button[type=submit]').click();
      assert.equal(await page.locator('#city').getAttribute('aria-invalid'), 'true');
      await page.locator('#city').fill('Jequié/BA');
      await page.locator('#subject').selectOption('laudos');
      await page.locator('#deadline').fill('A combinar na proposta');
      await page.locator('#contactModal .dialog-scroll').evaluate(element => { element.scrollTop = 0; });
      await capture('form-top');
    });
    await check('encoded WhatsApp opening, honest status and local-only event payload', async () => {
      await page.locator('#contactForm button[type=submit]').click();
      const calls = await page.evaluate(() => window.__qa.opened);
      assert.equal(calls.length, 1);
      const url = new URL(calls[0].url);
      assert.equal(url.origin, 'https://wa.me');
      assert.ok(url.searchParams.get('text').includes('Cidade/UF: Jequié/BA'));
      assert.ok(url.searchParams.get('text').includes('Serviço de interesse: Vistorias, laudos e perícias'));
      assert.ok(url.searchParams.get('text').includes('Condomínio residencial'));
      assert.ok(url.searchParams.get('text').includes('fissuras & infiltração'));
      assert.ok(url.searchParams.get('text').includes('Prazo desejado: A combinar na proposta'));
      assert.equal(calls[0].features, 'noopener,noreferrer');
      assert.match(await page.locator('#contactStatus').textContent(), /ainda não recebeu/);
      assert.equal(await page.locator('#whatsappFallback').getAttribute('href'), calls[0].url);
      const events = await page.evaluate(() => window.__qa.events);
      assert.equal(events.filter(event => event.event === 'form_open').length, 1);
      assert.equal(events.filter(event => event.event === 'service_select' && event.service === 'laudos').length, 1);
      assert.equal(events.filter(event => event.event === 'whatsapp_open').length, 1);
      assert.ok(events.every(event => Object.keys(event).sort().join(',') === 'event,page,service'));
      assert.ok(events.every(event => !JSON.stringify(event).includes('Sintética') && !JSON.stringify(event).includes('infiltração')));
      result.events.push(...events);
      assert.deepEqual(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length })), { local: 0, session: 0 });
    });
    await check('Clipboard denied fallback, selectable text, scroll and keyboard loop', async () => {
      await page.locator('#copyRequestMessage').click();
      await page.locator('#requestMessageFallback').waitFor({ state: 'visible' });
      const selection = await page.locator('#requestMessageText').evaluate(element => ({ start: element.selectionStart, end: element.selectionEnd, length: element.value.length, value: element.value }));
      assert.equal(selection.start, 0); assert.equal(selection.end, selection.length);
      assert.ok(selection.value.includes('Nome: Pessoa QA Sintética'));
      assert.match(await page.locator('#requestCopyStatus').textContent(), /Ctrl\+C/);
      const dialog = await page.locator('#contactModal').boundingBox();
      assert.ok(dialog && dialog.x >= 0 && dialog.y >= 0 && dialog.x + dialog.width <= width + 1 && dialog.y + dialog.height <= height + 1);
      const closeButton = await page.locator('#contactModal .dialog-close').boundingBox();
      assert.ok(closeButton && closeButton.y >= 0 && closeButton.y + closeButton.height <= height, 'close control stays visible while the form scrolls');
      await page.locator('#requestMessageText').scrollIntoViewIfNeeded();
      result.copyFallbackGeometry = await page.locator('#contactModal').evaluate(dialog => {
        return [dialog, ...dialog.querySelectorAll('.dialog-shell, .dialog-header, .dialog-scroll, .dialog-close')].map(element => {
          const box = element.getBoundingClientRect(); const style = getComputedStyle(element);
          return { element: element.id || element.className, top: box.top, bottom: box.bottom, height: box.height, scrollTop: element.scrollTop, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight, overflow: style.overflow };
        });
      });
      await capture('form-copy-fallback');
      await checkTrap('#contactModal');
      await closeContact();
      assert.equal(await page.locator('.commercial-hero [data-open-contact]').evaluate(element => element === document.activeElement), true);
    });
    await check('blocked popup retains message and fallback without announcing receipt', async () => {
      await page.locator('.commercial-hero [data-open-contact]').click();
      assert.equal(await page.locator('#name').inputValue(), 'Pessoa QA Sintética');
      await page.evaluate(() => { window.open = () => { throw new DOMException('Blocked by local QA', 'SecurityError'); }; });
      const previousOpenEvents = await page.evaluate(() => window.__qa.events.filter(event => event.event === 'whatsapp_open').length);
      await page.locator('#contactForm button[type=submit]').click();
      assert.equal(await page.locator('#whatsappFallback').isVisible(), true);
      assert.equal(await page.locator('#copyRequestMessage').isVisible(), true);
      assert.match(await page.locator('#contactStatus').textContent(), /não recebeu/);
      assert.equal(await page.evaluate(() => window.__qa.events.filter(event => event.event === 'whatsapp_open').length), previousOpenEvents);
      await closeContact();
    });
    await check('contact shortcuts and ELO occupy distinct touch areas', async () => {
      await page.locator('.contact-shortcuts').scrollIntoViewIfNeeded();
      const buttons = await page.locator('.contact-shortcuts .shortcut, #eloLauncher').evaluateAll(elements => elements.map(element => {
        const box = element.getBoundingClientRect(); return { id: element.id || element.getAttribute('aria-label'), x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
      }));
      assert.ok(buttons.every(button => button.width >= 40 && button.height >= 40));
      for (let a = 0; a < buttons.length; a++) for (let b = a + 1; b < buttons.length; b++) {
        const overlap = Math.min(buttons[a].right, buttons[b].right) > Math.max(buttons[a].x, buttons[b].x) && Math.min(buttons[a].bottom, buttons[b].bottom) > Math.max(buttons[a].y, buttons[b].y);
        assert.equal(overlap, false, `${buttons[a].id} and ${buttons[b].id} do not overlap`);
      }
    });
    await check(contact.email ? 'email modal Clipboard fallback, Tab and Escape' : 'absent office email has no shortcut, modal or empty mailto', async () => {
      if (!contact.email) {
        assert.equal(await page.locator('#emailContact, #emailModal, #officeEmailAddress').count(), 0);
        assert.equal(await page.locator('a[href^="mailto:"]').count(), 0);
        const jsonLd = (await page.locator('script[type="application/ld+json"]').allTextContents()).join('\n');
        assert.doesNotMatch(jsonLd, /"email"\s*:/);
        return;
      }
      await page.locator('#emailContact').click();
      await page.locator('#emailModal').waitFor({ state: 'visible' });
      await page.locator('#copyOfficeEmail').click();
      await page.waitForFunction(() => document.getElementById('emailCopyStatus').textContent.includes('selecionado'));
      assert.equal(await page.evaluate(() => window.getSelection().toString()), contact.email);
      await checkTrap('#emailModal');
      await capture('email-modal');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#emailModal').evaluate(element => element.open), false);
      assert.equal(await page.locator('#emailContact').evaluate(element => element === document.activeElement), true);
    });
    await check('ELO opens and closes without submitting a question', async () => {
      await page.locator('#eloLauncher').click();
      await page.locator('#eloPanel').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#eloInput').inputValue(), '');
      assert.equal(await page.locator('#eloMessages [data-speaker=visitor]').count(), 0);
      if (width < 900) {
        assert.equal(await page.locator('#eloPanel').getAttribute('aria-modal'), 'true');
        assert.equal(await page.locator('.mar-site-content').evaluate(element => element.inert), true);
        await checkTrap('#eloPanel');
        await page.evaluate(() => history.back());
        await page.locator('#eloPanel').waitFor({ state: 'hidden' });
        assert.equal(new URL(page.url()).pathname, '/');
        assert.equal(await page.locator('.mar-site-content').evaluate(element => element.inert), false);
      } else await page.locator('#eloClose').click();
      assert.equal(await page.locator('#eloLauncher').getAttribute('aria-expanded'), 'false');
      await page.locator('#eloLauncher').click();
      await page.locator('#eloPanel').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.locator('#eloPanel').waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#eloLauncher').evaluate(element => element === document.activeElement), true);
    });
    for (const [route, service] of [['/empresa/fiscalizacao-de-obras/', 'fiscalizacao'], ['/empresa/laudos-tecnicos-e-pericias/', 'laudos']]) {
      await check(`service CTA context ${service}`, async () => {
        await page.goto(origin + route, { waitUntil: 'networkidle' });
        await page.locator(`.seo-hero [data-open-contact][data-service-interest=${service}]`).click();
        assert.equal(await page.locator('#subject').inputValue(), service);
        await closeContact();
      });
    }
    await check('business CTA selects technical support', async () => {
      await page.goto(origin + '/', { waitUntil: 'networkidle' });
      await page.locator('[data-open-contact][data-service-interest=apoio-empresas]').click();
      assert.equal(await page.locator('#subject').inputValue(), 'apoio-empresas');
      await closeContact();
    });
    result.status = 'passed';
    console.log(`Contact browser QA ${width}px: ${result.checks.length} checks passed.`);
    await context.close();
  }
  assert.deepEqual(receipt.pageErrors, [], 'no uncaught browser JavaScript errors');
  assert.deepEqual(receipt.failedLocalRequests, [], 'all requested local assets load');
  receipt.unexpectedConsoleErrors = receipt.consoleErrors.filter(error => !error.text.includes('net::ERR_BLOCKED_BY_CLIENT'));
  assert.deepEqual(receipt.unexpectedConsoleErrors, [], 'no unexpected browser console errors');
  assert.ok(receipt.blockedExternal.every(request => request.method === 'GET' && request.path === '/api/health'), 'only preserved ELO warmup may attempt external access; every request is blocked');
  receipt.status = 'passed';
} catch (error) {
  failure = error; receipt.status = 'failed'; receipt.failure = { message: error.message, stack: error.stack };
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  receipt.completedAt = new Date().toISOString();
  receipt.counters = {
    widths: receipt.widths.length, checksPassed: receipt.widths.reduce((sum, row) => sum + row.checks.length, 0),
    pageErrors: receipt.pageErrors.length, consoleErrors: receipt.consoleErrors.length, unexpectedConsoleErrors: receipt.unexpectedConsoleErrors?.length || 0,
    failedLocalRequests: receipt.failedLocalRequests.length, blockedExternal: receipt.blockedExternal.length,
  };
  await writeFile(new URL('receipt.json', output), JSON.stringify(receipt, null, 2) + '\n');
}
if (failure) throw failure;
console.log(JSON.stringify(receipt.counters));

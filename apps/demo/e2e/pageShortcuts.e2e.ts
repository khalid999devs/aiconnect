// The keys a visitor types in a Web Component stay in its field, on a page with shortcuts of its own. The page opens
// its search on "/" and turns its pages with the arrows, and leaves both alone while a text field has the focus. It
// reads that field off the event's target, as VitePress does, or off document.activeElement, as Sphinx and Nextra do.
// Both name the element around the module's shadow root, so the page took the key and the question lost it.

import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const SCRIPT = fileURLToPath(new URL('../../../packages/elements/dist/aiconnect-elements.js', import.meta.url));
const READINGS = { 'the event\'s target': 'event.target', 'document.activeElement': 'document.activeElement' };
const FIELDS = { chat: 'textbox', search: 'searchbox' } as const;
const QUESTION = 'What does scripts/pose do?';

async function openDocs(page: Page, field: string, content: string) {
  await page.route('/docs', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html lang="en"><body>
      <input id="search" aria-label="Search the docs"><p id="turned">Page 2</p>${content}
      <script src="/built/aiconnect-elements.js"></script>
      <script>
        document.addEventListener('keydown', (event) => {
          if (/^(INPUT|TEXTAREA|SELECT)$/.test(${field}.tagName)) {
            return;
          }
          if (event.key === '/' || (event.key === 'k' && event.ctrlKey)) {
            event.preventDefault();
            document.getElementById('search').focus();
          } else if (event.key === 'ArrowLeft') {
            document.getElementById('turned').textContent = 'Page 1';
          }
        });
      </script></body></html>`,
  }));
  await page.route('/built/aiconnect-elements.js', (route) => route.fulfill({
    path: SCRIPT, contentType: 'text/javascript',
  }));
  await page.goto('/docs');
}

for (const [name, field] of Object.entries(READINGS)) {
  for (const [element, role] of Object.entries(FIELDS)) {
    test(`a page that reads the field off ${name} takes no key typed in the ${element} element`, async ({ page }) => {
      await openDocs(page, field, `<aiconnect-${element}></aiconnect-${element}>`);
      const question = page.locator(`aiconnect-${element}`).getByRole(role);
      await question.click();
      await page.keyboard.type(QUESTION);
      await page.keyboard.press('ArrowLeft');
      await expect(question).toHaveValue(QUESTION);
      await expect(question).toBeFocused();
      await expect(page.locator('#search')).toHaveValue('');
      await expect(page.locator('#turned')).toHaveText('Page 2');
    });
  }
}

test('the page keeps its own shortcuts: Ctrl+K from the question, and "/" from the page', async ({ page }) => {
  await openDocs(page, 'event.target', '<aiconnect-chat></aiconnect-chat>');
  const search = page.locator('#search');
  await page.locator('aiconnect-chat').getByRole('textbox').click();
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await page.locator('#turned').click();
  await expect(search).not.toBeFocused();
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
});

test('Escape in the question still closes the popup', async ({ page }) => {
  await openDocs(page, 'event.target', '<aiconnect-chat variant="popup"></aiconnect-chat>');
  const chat = page.locator('aiconnect-chat');
  await chat.locator('.aic-fab').click();
  await chat.getByRole('textbox').click();
  await page.keyboard.press('Escape');
  await expect(chat.locator('.aic-popup')).toBeHidden();
});

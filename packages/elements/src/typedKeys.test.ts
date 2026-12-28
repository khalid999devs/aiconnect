import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTypedInField } from './typedKeys.ts';
import type { TypedKey } from './typedKeys.ts';

const ROOT = { name: 'shadow root' } as unknown as Node;
const PAGE = { name: 'document' } as unknown as Node;

function press(key: string, { tag = 'TEXTAREA', root = ROOT, held = [] as string[] } = {}): TypedKey {
  const field = { tagName: tag, getRootNode: () => root } as unknown as EventTarget;
  return {
    key,
    ctrlKey: held.includes('Control'),
    metaKey: held.includes('Meta'),
    composedPath: () => [field],
    getModifierState: (name) => held.includes(name),
  };
}

test('a key typed in a module\'s field stays in the module, in the chat as in the search bar', () => {
  for (const key of ['/', 's', '?', ' ', 'ArrowLeft', 'Enter', 'Backspace']) {
    assert.equal(isTypedInField(press(key), ROOT), true, key);
    assert.equal(isTypedInField(press(key, { tag: 'INPUT' }), ROOT), true, key);
  }
});

test('Escape goes on to the document, where the panel and the popup close on it', () => {
  assert.equal(isTypedInField(press('Escape'), ROOT), false);
});

test('a site\'s shortcut with Ctrl or Cmd still reaches the page, and a character written with AltGr does not', () => {
  assert.equal(isTypedInField(press('k', { held: ['Control'] }), ROOT), false);
  assert.equal(isTypedInField(press('k', { held: ['Meta'] }), ROOT), false);
  assert.equal(isTypedInField(press('/', { held: ['Control', 'AltGraph'] }), ROOT), true);
});

test('a key pressed on a button, or in a field the page draws in the element, is the page\'s', () => {
  assert.equal(isTypedInField(press('/', { tag: 'BUTTON' }), ROOT), false);
  assert.equal(isTypedInField(press('/', { root: PAGE }), ROOT), false);
});

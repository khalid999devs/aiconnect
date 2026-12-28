// Keeps the keys a visitor types in a module's field away from the page's own shortcuts. A page that opens its search
// on "/" or turns its pages with the arrows leaves the key alone while a text field has the focus, and it reads the
// field off the event's target or off document.activeElement. For a field in a shadow root, both name the element
// around it, so the page takes the key and the visitor's question loses it.

const FIELDS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

// The part of the event the check reads, so the tests play a key with plain objects.
export interface TypedKey {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  composedPath: () => EventTarget[];
  getModifierState: (key: string) => boolean;
}

/**
 * True for a key that writes or moves in a field of `root`. Escape goes on to the document, where the panel and the
 * popup close on it, and so does a key held with Ctrl or Cmd, such as a site's Ctrl+K. AltGr, which Windows reports as
 * Ctrl and Alt, writes characters such as @ and / on many keyboards. A field the page draws itself in the element's
 * footer or its result cards is the page's, so its keys go on.
 */
export function isTypedInField(event: TypedKey, root: Node): boolean {
  const field = event.composedPath()[0] as Element | undefined;
  if (!field || !FIELDS.has(field.tagName) || field.getRootNode() !== root) {
    return false;
  }
  const command = (event.ctrlKey || event.metaKey) && !event.getModifierState('AltGraph');
  return event.key !== 'Escape' && !command;
}

// keyup goes on, so a page that follows the keys held down sees the release of one pressed before the field had the
// focus, such as the shortcut that opened the chat.
export function keepTypedKeys(root: ShadowRoot): void {
  for (const type of ['keydown', 'keypress'] as const) {
    root.addEventListener(type, (event) => {
      if (isTypedInField(event as KeyboardEvent, root)) {
        event.stopPropagation();
      }
    });
  }
}

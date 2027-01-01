import { CreateSvg, h } from '/src/domUtils.js';

const ICONS = {
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M9 7h7M9 11h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  device: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M9 20h6m-3-4v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7m-2-12v5h5m4-4v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  heart:
    '<path d="M20.8 4.6a5.3 5.3 0 0 0-7.4 0L12 6l-1.4-1.4a5.3 5.3 0 0 0-7.4 7.5l1.4 1.4L12 21l7.4-7.5 1.4-1.4a5.3 5.3 0 0 0 0-7.5Z"/>',
  shield: '<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9Z"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8Z"/>',
  speed: '<path d="M4 17a8 8 0 1 1 16 0M12 16l4-5M3 20h18"/>',
  edit: '<path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14v6Z"/>',
  bag: '<path d="M6 8h12l3 13H3L6 8Zm3 0V5a3 3 0 0 1 6 0v3"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
} as const;

export type Icon = keyof typeof ICONS;

export function icon(name: Icon): SVGSVGElement {
  return lineIcon(ICONS[name]);
}

export function lineIcon(path: string): SVGSVGElement {
  const svg = CreateSvg(path, 20, 20);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.55');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

export function button(label: string, className: string, action: () => void, glyph?: Icon) {
  return h('button', { type: 'button', className, onclick: action }, [
    ...(glyph ? [icon(glyph)] : []),
    document.createTextNode(label),
  ]);
}

export function labelInput(label: string, input: HTMLElement, className = ''): HTMLLabelElement {
  return h('label', { className: className ? `field ${className}` : 'field' }, [
    h('span', { textContent: label }),
    input,
  ]);
}

export function showCharacterDialog(
  dialog: HTMLDialogElement,
  title: string,
  form: HTMLFormElement
) {
  const close = button('', 'icon-button', () => dialog.close(), 'close');
  close.ariaLabel = 'Close';
  dialog.replaceChildren(
    h('div', { className: 'dialog-header' }, [
      h('h2', { id: 'character-dialog-title', textContent: title }),
      close,
    ]),
    form
  );
  dialog.showModal();
  form.querySelector<HTMLElement>('input, select, textarea')?.focus();
}

export function required<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

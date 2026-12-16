import { stripVTControlCharacters } from 'node:util';
import stringWidth from 'string-width';
import type { TerminalElement } from './renderer.js';

type Line = { text: string; control?: TerminalElement };

const blockTags = new Set([
  'article', 'aside', 'div', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'header', 'main', 'p', 'section', 'ul', 'li',
]);

function hidden(element: TerminalElement): boolean {
  return element.hidden || element.attributes.has('hidden');
}

function cleanText(text: string): string {
  return stripVTControlCharacters(text).replace(/\s+/gu, ' ').replace(/\p{Cc}/gu, '').trim();
}

function inlineText(node: TerminalElement['children'][number]): string {
  if (node.kind !== 'element') return node.kind === 'text' ? node.value : '';
  if (hidden(node)) return '';
  return node.children.map(inlineText).join('');
}

function collectLines(root: TerminalElement): Line[] {
  const lines: Line[] = [];
  let text = '';

  function flushText(): void {
    const cleaned = cleanText(text);
    if (cleaned) lines.push({ text: cleaned });
    text = '';
  }

  function visit(node: TerminalElement['children'][number]): void {
    if (node.kind !== 'element') {
      if (node.kind === 'text') text += node.value;
      return;
    }
    if (hidden(node)) return;
    if (node.tagName === 'br') {
      flushText();
      return;
    }
    if (node.tagName === 'button' || node.isTextInput) {
      flushText();
      lines.push({ text: cleanText(inlineText(node)), control: node });
      return;
    }

    const block = blockTags.has(node.tagName);
    if (block) flushText();
    if (node.tagName === 'li') text += '• ';
    for (const child of node.children) visit(child);
    if (block) flushText();
  }

  visit(root);
  flushText();
  return lines;
}

const graphemes = new Intl.Segmenter();

export function fitLine(text: string, columns: number): string {
  if (stringWidth(text) <= columns) return text;
  if (columns < 1) return '';
  let fitted = '';
  let width = 0;
  for (const { segment } of graphemes.segment(text)) {
    width += stringWidth(segment);
    if (width + 1 > columns) break;
    fitted += segment;
  }
  return `${fitted}…`;
}

function wrapLine(text: string, columns: number): string[] {
  if (stringWidth(text) <= columns) return [text];
  const rows: string[] = [];
  let row = '';
  let width = 0;
  for (const { segment } of graphemes.segment(text)) {
    const size = stringWidth(segment);
    if (width + size > columns && row) {
      rows.push(row);
      row = '';
      width = 0;
    }
    // A one-column terminal cannot display a double-width grapheme.
    row += size <= columns ? segment : '…';
    width += Math.min(size, columns);
  }
  if (row) rows.push(row);
  return rows;
}

function cleanInput(value: string): string {
  return stripVTControlCharacters(value).replace(/[\p{Cc}\u2028\u2029]/gu, '');
}

function inputLine(input: TerminalElement, focused: boolean, columns: number): string {
  const prefix = focused ? '› < ' : '  < ';
  if (!focused) return fitLine(prefix + cleanInput(input.value) + ' >', columns);

  // Reserve the caret before allocating space to decoration and surrounding text.
  const decorated = columns >= 9;
  const available = columns - (decorated ? 7 : 1);
  const caret = graphemes.segment(input.value).containing(input.caret)?.index ?? input.value.length;
  const before = cleanInput(input.value.slice(0, caret));
  const after = cleanInput(input.value.slice(caret));
  const left = graphemes.segment(before);
  const reserveRight = Math.min(Math.floor(available / 2), stringWidth(after));
  let used = 0;
  let start = before.length;
  while (start > 0) {
    const previous = left.containing(start - 1)!;
    const width = stringWidth(previous.segment);
    if (used + width > available - reserveRight) break;
    used += width;
    start = previous.index;
  }
  let field = before.slice(start) + '│';
  for (const { segment } of graphemes.segment(after)) {
    used += stringWidth(segment);
    if (used > available) break;
    field += segment;
  }
  return decorated ? prefix + field + ' >' : field;
}

function formatLine({ text, control }: Line, focused?: TerminalElement, columns = Infinity): string {
  if (!control) return text;
  if (control.isTextInput) return inputLine(control, control === focused, columns);
  if (control.isDisabled) return `  ( ${text} )`;
  return `${control === focused ? '›' : ' '} [ ${text} ]`;
}

export class TerminalScreen {
  private focused: TerminalElement | undefined;
  private top = 0;
  private pageSize = 1;
  private followFocus = true;

  constructor(private readonly root: TerminalElement) {}

  moveFocus(offset: number): void {
    const controls = this.syncFocus(collectLines(this.root));
    if (!this.focused) return;
    const current = controls.indexOf(this.focused);
    this.setFocus(controls[(current + offset + controls.length) % controls.length]);
    this.revealFocus();
  }

  activeControl(): TerminalElement | undefined {
    this.syncFocus(collectLines(this.root));
    return this.focused;
  }

  activeButton(): TerminalElement | undefined {
    const control = this.activeControl();
    return control?.tagName === 'button' ? control : undefined;
  }

  scrollPage(direction: 1 | -1): void {
    this.followFocus = false;
    this.top += direction * this.pageSize;
  }

  revealFocus(): void {
    this.followFocus = true;
  }

  snapshot(): string {
    return collectLines(this.root).map(line => formatLine(line)).join('\n');
  }

  frame(columns: number, rows: number): string[] {
    if (columns < 1 || rows < 1) return [];
    this.pageSize = rows;
    const lines = collectLines(this.root);
    this.syncFocus(lines);
    const display: string[] = [];
    for (const line of lines) {
      const wrapped = wrapLine(formatLine(line, this.focused, columns), columns);
      if (this.followFocus && this.focused && line.control === this.focused) {
        const start = display.length;
        const end = start + Math.min(wrapped.length, rows);
        this.top = Math.max(end - rows, Math.min(start, this.top));
      }
      for (const row of wrapped) display.push(row);
    }
    this.top = Math.max(0, Math.min(this.top, display.length - rows));
    return display.slice(this.top, this.top + rows);
  }

  private syncFocus(lines: Line[]): TerminalElement[] {
    const controls = lines.flatMap(({ control }) => control && !control.isDisabled ? [control] : []);
    if (!this.focused || !controls.includes(this.focused)) this.setFocus(controls[0]);
    return controls;
  }

  private setFocus(next: TerminalElement | undefined): void {
    if (this.focused === next) return;
    this.focused?.dispatch('blur');
    this.focused = next;
    this.focused?.dispatch('focus');
    this.revealFocus();
  }
}

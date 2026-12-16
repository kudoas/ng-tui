import { stripVTControlCharacters } from 'node:util';
import stringWidth from 'string-width';
import type { TerminalElement } from './renderer.js';

type Line = { text: string; button?: TerminalElement };

const blockTags = new Set([
  'article', 'aside', 'div', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'header', 'main', 'p', 'section', 'ul', 'li',
]);

function hidden(element: TerminalElement): boolean {
  return element.hidden || element.attributes.has('hidden');
}

function enabled(button: TerminalElement): boolean {
  return !button.disabled && !button.attributes.has('disabled');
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
    if (node.tagName === 'button') {
      flushText();
      lines.push({ text: cleanText(inlineText(node)), button: node });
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

export class TerminalScreen {
  private focused: TerminalElement | undefined;
  private top = 0;

  constructor(private readonly root: TerminalElement) {}

  moveFocus(offset: number): void {
    const buttons = this.syncFocus(collectLines(this.root));
    if (!buttons.length) return;
    const current = this.focused ? buttons.indexOf(this.focused) : 0;
    this.focused = buttons[(current + offset + buttons.length) % buttons.length];
  }

  activeButton(): TerminalElement | undefined {
    this.syncFocus(collectLines(this.root));
    return this.focused;
  }

  snapshot(): string {
    return collectLines(this.root).map(line => this.format(line)).join('\n');
  }

  frame(columns: number, rows: number): string[] {
    const lines = collectLines(this.root);
    this.syncFocus(lines);
    this.top = Math.min(this.top, Math.max(0, lines.length - rows));
    if (this.focused) {
      const index = lines.findIndex(line => line.button === this.focused);
      if (index < this.top) this.top = index;
      if (index >= this.top + rows) this.top = index - rows + 1;
    }
    return lines.slice(this.top, this.top + rows).map(line => fitLine(this.format(line), columns));
  }

  private syncFocus(lines: Line[]): TerminalElement[] {
    const buttons = lines.flatMap(({ button }) => button && enabled(button) ? [button] : []);
    if (!this.focused || !buttons.includes(this.focused)) this.focused = buttons[0];
    return buttons;
  }

  private format({ text, button }: Line): string {
    if (!button) return text;
    if (!enabled(button)) return `  ( ${text} )`;
    return `${button === this.focused ? '›' : ' '} [ ${text} ]`;
  }
}

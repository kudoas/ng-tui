import type { Key } from 'node:readline';
import type { TerminalElement, TerminalRenderer } from './renderer.js';
import type { TerminalScreen } from './screen.js';

const graphemes = new Intl.Segmenter();
const keyNames: Record<string, string> = {
  return: 'Enter',
  enter: 'Enter',
  space: ' ',
  escape: 'Escape',
  backspace: 'Backspace',
  tab: 'Tab',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  pageup: 'PageUp',
  pagedown: 'PageDown',
};

function edit(input: TerminalElement, key: string): void {
  const { value, caret } = input;
  if (key === 'ArrowLeft' || key === 'Backspace') {
    const previous = graphemes.segment(value).containing(caret - 1);
    if (!previous) return;
    if (key === 'Backspace') input.value = value.slice(0, previous.index) + value.slice(caret);
    input.caret = previous.index;
    if (key === 'ArrowLeft') return;
  } else if (key === 'ArrowRight') {
    input.caret += graphemes.segment(value).containing(caret)?.segment.length ?? 0;
    return;
  } else if (/^[^\p{Cc}\u2028\u2029]$/u.test(key)) {
    input.value = value.slice(0, caret) + key + value.slice(caret);
    const inserted = graphemes.segment(input.value).containing(caret);
    if (inserted) input.caret = inserted.index + inserted.segment.length;
  } else {
    return;
  }
  input.dispatch('input');
}

export function handleKey(
  screen: TerminalScreen,
  renderer: TerminalRenderer,
  text: string | undefined,
  key: Key,
): void {
  // Node also sets meta for a standalone Escape key.
  if (key.ctrl || (key.meta && key.name !== 'escape')) return;
  const name = keyNames[key.name ?? ''] ?? text;
  if (!name) return;
  const control = screen.activeControl();
  if (control && !control.dispatch('keydown', name)) return;

  if (name === 'PageUp' || name === 'PageDown') {
    screen.scrollPage(name === 'PageUp' ? -1 : 1);
    return;
  }
  screen.revealFocus();
  if (name === 'Tab' || name === 'ArrowUp' || name === 'ArrowDown') {
    const backward = name === 'ArrowUp' || (name === 'Tab' && key.shift);
    screen.moveFocus(backward ? -1 : 1);
  } else if (control?.isTextInput) {
    if (name === 'Enter') renderer.submitFrom(control);
    else edit(control, name);
  } else if (control && (name === 'Enter' || name === ' ')) {
    renderer.click(control);
  }
}

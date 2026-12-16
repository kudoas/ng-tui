import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import stringWidth from 'string-width';
import { TerminalRenderer } from '../src/renderer.js';
import { TerminalScreen } from '../src/screen.js';

function createScreen() {
  const renderer = new TerminalRenderer();
  const screen = new TerminalScreen(renderer.root);

  function append(tag: string, text = '', parent = renderer.root) {
    const element = renderer.createElement(tag);
    renderer.appendChild(parent, element);
    if (text) renderer.appendChild(element, renderer.createText(text));
    return element;
  }

  return { renderer, screen, append };
}

test('focus follows visible enabled controls, firing events only on transitions', () => {
  const { renderer, screen, append } = createScreen();
  const input = append('input');
  const hidden = append('section');
  hidden.hidden = true;
  append('input', '', hidden);
  renderer.setAttribute(append('input'), 'disabled', '');
  const button = append('button', 'Add');
  const events: string[] = [];
  for (const control of [input, button]) {
    for (const type of ['focus', 'blur']) {
      renderer.listen(control, type, event => {
        events.push(`${event.target.tagName} ${event.type}`);
      });
    }
  }

  assert.doesNotMatch(screen.snapshot(), /│|›/);
  assert.deepEqual(events, []);
  screen.frame(30, 3);
  assert.equal(screen.activeControl(), input);
  screen.moveFocus(1);
  assert.equal(screen.activeControl(), button);
  renderer.insertBefore(renderer.root, button, input);
  screen.frame(30, 3);
  assert.equal(screen.activeControl(), button);
  screen.moveFocus(-1);
  assert.equal(screen.activeControl(), input);
  assert.deepEqual(events, [
    'input focus', 'input blur', 'button focus', 'button blur', 'input focus',
  ]);
  input.disabled = true;
  assert.equal(screen.activeControl(), button);
  button.hidden = true;
  assert.equal(screen.activeControl(), undefined);
  assert.deepEqual(events.slice(-3), ['input blur', 'button focus', 'button blur']);
});

const emoji = '\u{1F469}\u200D\u{1F4BB}';
const wide = '\u754C';

test('a single-line field keeps its caret visible and preserves typed spaces and graphemes', () => {
  const { renderer, screen, append } = createScreen();
  const input = append('input');
  renderer.setProperty(input, 'value', `some  text${emoji}${wide}`);
  assert.ok(screen.snapshot().includes(`some  text${emoji}${wide}`));
  assert.ok(screen.frame(11, 1)[0].includes(`${emoji}${wide}│`));
  input.caret = 'some  text'.length;
  assert.ok(screen.frame(11, 1)[0].includes(`xt│${emoji}`));
  for (const columns of [1, 2, 3, 8, 9, 12, 40]) {
    const [field] = screen.frame(columns, 1);
    assert.ok(field.includes('│'));
    assert.ok(stringWidth(field) <= columns);
  }
  renderer.setProperty(input, 'value', '');
  assert.doesNotMatch(screen.frame(40, 1)[0], /some/);
});

test('input and button text cannot inject terminal control sequences', () => {
  const { screen, append } = createScreen();
  const unsafe = '\x1b[31mhello\x1b[0m\x07\x9b2J';
  append('input').value = unsafe;
  append('button', unsafe);
  assert.doesNotMatch(screen.snapshot(), /[\x00-\x09\x0b-\x1f\x7f-\x9f]/u);
  for (const line of screen.frame(40, 3)) {
    assert.ok(line.includes('hello'));
    assert.doesNotMatch(line, /\p{Cc}/u);
  }
});

test('paragraphs and list items reflow without splitting graphemes', () => {
  const { screen, append } = createScreen();
  const accent = 'e\u0301';
  append('p', `A${emoji}${wide}${accent}`);
  append('li', 'abcd');
  const narrow = screen.frame(3, 8);
  assert.deepEqual(narrow, [`A${emoji}`, `${wide}${accent}`, '• a', 'bcd']);
  assert.deepEqual(screen.frame(8, 8), [`A${emoji}${wide}${accent}`, '• abcd']);
  assert.deepEqual(screen.frame(3, 8), narrow);
});

test('Page Up and Page Down reach both ends of a text-only view', () => {
  const { screen, append } = createScreen();
  append('p', 'abcdefghijklmno');
  assert.deepEqual(screen.frame(3, 2), ['abc', 'def']);
  screen.scrollPage(1);
  assert.deepEqual(screen.frame(3, 2), ['ghi', 'jkl']);
  screen.scrollPage(1);
  assert.deepEqual(screen.frame(3, 2), ['jkl', 'mno']);
  screen.scrollPage(-1);
  screen.scrollPage(-1);
  assert.deepEqual(screen.frame(3, 2), ['abc', 'def']);
});

test('manual paging persists across redraws until focus navigation or editing', () => {
  const { screen, append } = createScreen();
  append('input');
  append('button', 'Add');
  append('p', 'A long paragraph that takes more than one page');
  assert.ok(screen.frame(12, 2)[0].includes('│'));
  screen.scrollPage(1);
  const page = screen.frame(12, 2);
  assert.doesNotMatch(page.join(''), /│|Add/);
  assert.deepEqual(screen.frame(12, 2), page);
  screen.moveFocus(1);
  assert.ok(screen.frame(12, 2).some(line => line.includes('› [ Add ]')));
  screen.moveFocus(-1);
  screen.scrollPage(1);
  screen.frame(12, 2);
  screen.revealFocus();
  assert.ok(screen.frame(12, 2)[0].includes('│'));
});

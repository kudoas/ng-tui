import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Renderer2,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { renderToText } from '../src/index.js';
import { handleKey } from '../src/keyboard.js';
import { TerminalRenderer, type TerminalElement } from '../src/renderer.js';
import { TerminalScreen } from '../src/screen.js';

test('edits a field by grapheme and preserves the caret on an echoed value binding', () => {
  const renderer = new TerminalRenderer();
  const screen = new TerminalScreen(renderer.root);
  const input = renderer.createElement('input');
  const emoji = '\u{1F469}\u200D\u{1F4BB}';
  const changes: string[] = [];
  renderer.setProperty(input, 'value', 'az');
  renderer.appendChild(renderer.root, input);
  renderer.listen(input, 'input', event => {
    changes.push(event.target.value);
    renderer.setProperty(input, 'value', event.target.value);
  });

  handleKey(screen, renderer, undefined, { name: 'left' });
  handleKey(screen, renderer, ' ', { name: 'space' });
  for (const character of emoji) handleKey(screen, renderer, character, {});
  assert.equal(input.value, `a ${emoji}z`);
  handleKey(screen, renderer, undefined, { name: 'left' });
  assert.equal(input.caret, 2);
  handleKey(screen, renderer, undefined, { name: 'right' });
  assert.equal(input.caret, 2 + emoji.length);
  handleKey(screen, renderer, undefined, { name: 'backspace' });
  assert.equal(input.value, 'a z');
  assert.equal(input.caret, 2);
  assert.equal(changes.at(-1), 'a z');
  renderer.setProperty(input, 'value', '');
  assert.equal(input.caret, 0);
  handleKey(screen, renderer, undefined, { name: 'backspace' });
  assert.equal(changes.at(-1), 'a z');
});

test('implicit submit skips hidden buttons and respects disabled and canceled clicks', () => {
  const renderer = new TerminalRenderer();
  const form = renderer.createElement('form');
  const field = renderer.createElement('input');
  const hidden = renderer.createElement('button');
  const submit = renderer.createElement('button');
  renderer.setAttribute(hidden, 'hidden', '');
  renderer.setProperty(submit, 'disabled', true);
  for (const child of [field, hidden, submit]) renderer.appendChild(form, child);
  let submitted = 0;
  renderer.listen(form, 'submit', () => { submitted++; });
  renderer.listen(hidden, 'click', () => assert.fail('activated hidden button'));
  renderer.submitFrom(field);
  assert.equal(submitted, 0);
  renderer.setProperty(submit, 'disabled', false);
  const unlisten = renderer.listen(submit, 'click', () => false);
  renderer.submitFrom(field);
  assert.equal(submitted, 0);
  unlisten();
  renderer.submitFrom(field);
  assert.equal(submitted, 1);
});

test('Angular key handlers can cancel Enter and submit exactly once by field or button', async () => {
  const submissions: string[] = [];
  const keys: string[] = [];
  let removed!: TerminalElement;

  @Component({
    template: `
      <form (submit)="submit($event)">
        <input #field [value]="draft()" (input)="draft.set(field.value)" (keydown)="keydown($event)" />
        <button type="submit" [disabled]="!draft()">Add</button>
      </form>
    `,
  })
  class Form {
    readonly draft = signal('');
    readonly field = viewChild.required<ElementRef<TerminalElement>>('field');
    readonly renderer = inject(Renderer2) as TerminalRenderer;
    readonly changeDetector = inject(ChangeDetectorRef);

    keydown(event: KeyboardEvent): void {
      keys.push(event.key);
      if (event.key === 'Enter' && this.draft() === 'a') event.preventDefault();
    }

    submit(event: Event): void {
      event.preventDefault();
      submissions.push(this.draft());
      this.draft.set('');
    }

    ngAfterViewInit(): void {
      const screen = new TerminalScreen(this.renderer.root);
      removed = this.field().nativeElement;
      for (const key of ['a', 'return', 'b', 'return', 'c', 'tab', 'space']) {
        handleKey(screen, this.renderer, key.length === 1 ? key : undefined, { name: key });
        this.changeDetector.detectChanges();
      }
    }
  }

  await renderToText(Form);
  assert.deepEqual(submissions, ['ab', 'c']);
  assert.equal(removed.value, '');
  removed.dispatch('keydown', 'x');
  assert.deepEqual(keys, ['a', 'Enter', 'b', 'Enter', 'c', 'Tab']);
});

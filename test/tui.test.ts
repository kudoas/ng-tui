import { Component, DestroyRef, InjectionToken, inject, input, inputBinding } from '@angular/core';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { renderToText } from '../src/index.js';
import { TerminalRenderer } from '../src/renderer.js';
import { fitLine, TerminalScreen } from '../src/screen.js';

test('runs Angular templates and destroys each mounted application', async () => {
  const label = new InjectionToken<string>('label');
  let destroyed = 0;

  @Component({
    template: `
      <h1>{{ heading() }}</h1>
      @if (items().length) {
        <ul>@for (item of items(); track item) { <li>{{ item }}</li> }</ul>
      }
      <p [hidden]="true">非表示</p>
      <button [disabled]="true">{{ action }}</button>
    `,
  })
  class TestComponent {
    readonly heading = input.required<string>();
    readonly items = input.required<string[]>();
    readonly action = inject(label);

    constructor() {
      inject(DestroyRef).onDestroy(() => destroyed++);
    }
  }

  const render = (items: string[]) => renderToText(TestComponent, {
    providers: [{ provide: label, useValue: '終了' }],
    bindings: [inputBinding('heading', () => '見出し'), inputBinding('items', () => items)],
  });

  assert.equal(await render(['一つ目', '二つ目']), '見出し\n• 一つ目\n• 二つ目\n  ( 終了 )');
  assert.equal(await render([]), '見出し\n  ( 終了 )');
  assert.equal(destroyed, 2);
  assert.equal(typeof globalThis.document, 'undefined');
});

test('preserves focus when a button moves and skips disabled and removed buttons', () => {
  const renderer = new TerminalRenderer();
  const screen = new TerminalScreen(renderer.root);
  const first = renderer.createElement('button');
  const second = renderer.createElement('button');
  const disabled = renderer.createElement('button');
  renderer.setProperty(disabled, 'disabled', true);
  for (const button of [first, disabled, second]) renderer.appendChild(renderer.root, button);

  assert.equal(screen.activeButton(), first);
  screen.moveFocus(1);
  assert.equal(screen.activeButton(), second);
  renderer.insertBefore(renderer.root, second, first);
  assert.equal(renderer.nextSibling(second), first);
  assert.equal(screen.activeButton(), second);
  renderer.removeChild(renderer.root, second);
  assert.equal(renderer.parentNode(second), null);
  assert.equal(screen.activeButton(), first);

  let clicks = 0;
  const unlisten = renderer.listen(first, 'click', () => { clicks++; });
  renderer.click(first);
  unlisten();
  renderer.click(first);
  assert.equal(clicks, 1);
});

test('fits Japanese text and emoji in terminal columns', () => {
  assert.equal(fitLine('日本語', 5), '日本…');
  assert.equal(fitLine('👩‍💻界面', 3), '👩‍💻…');
  assert.equal(fitLine('abc', 0), '');
});

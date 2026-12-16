import '@angular/compiler';
import { IMAGE_CONFIG } from '@angular/common';
import {
  DOCUMENT,
  PLATFORM_ID,
  RendererFactory2,
  createComponent,
  getPlatform,
  platformCore,
  provideZonelessChangeDetection,
  type ApplicationConfig,
  type Binding,
  type Type,
} from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { stdin, stdout } from 'node:process';
import { emitKeypressEvents, type Key } from 'node:readline';
import { TerminalRendererFactory } from './renderer.js';
import { fitLine, TerminalScreen } from './screen.js';

export interface TuiOptions {
  providers?: ApplicationConfig['providers'];
  bindings?: Binding[];
}

async function mount<T>(component: Type<T>, options: TuiOptions, onRender: () => void) {
  const factory = new TerminalRendererFactory(onRender);
  const application = await createApplication(
    {
      providers: [
        ...(options.providers ?? []),
        provideZonelessChangeDetection(),
        { provide: RendererFactory2, useValue: factory },
        { provide: PLATFORM_ID, useValue: 'tui' },
        // Angular checks for preloaded styles and browser image diagnostics during startup.
        { provide: DOCUMENT, useValue: { head: { querySelectorAll: () => [] } } },
        {
          provide: IMAGE_CONFIG,
          useValue: { disableImageSizeWarning: true, disableImageLazyLoadWarning: true },
        },
      ],
    },
    { platformRef: getPlatform() ?? platformCore() },
  );

  const renderer = factory.renderer;
  try {
    const rootView = createComponent(component, {
      environmentInjector: application.injector,
      bindings: options.bindings,
    });
    application.attachView(rootView.hostView);
    renderer.appendChild(renderer.root, rootView.location.nativeElement);
    rootView.changeDetectorRef.detectChanges();
  } catch (error) {
    application.destroy();
    throw error;
  }
  return { application, renderer, screen: new TerminalScreen(renderer.root) };
}

/** Draw one frame as plain text, for pipes and tests. */
export async function renderToText<T>(component: Type<T>, options: TuiOptions = {}): Promise<string> {
  const { application, screen } = await mount(component, options, () => {});
  try {
    return screen.snapshot();
  } finally {
    application.destroy();
  }
}

const ENTER_SCREEN = '\u001b[?1049h\u001b[?25l';
const EXIT_SCREEN = '\u001b[?25h\u001b[?1049l';
const CLEAR_FRAME = '\u001b[H\u001b[2J';
const KEY_HELP = 'Tab / ↑↓ Move   Enter / Space Activate   Ctrl+C Quit';

let running = false;

/** Mount an Angular component in the current terminal. Resolves when the session closes. */
export async function runInTerminal<T>(component: Type<T>, options: TuiOptions = {}): Promise<void> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error('An interactive TTY is required. Use renderToText() for redirected output.');
  }
  if (running) throw new Error('The current terminal already has a running Angular TUI.');
  running = true;

  let draw: (() => void) | undefined;
  let drawPending = false;
  try {
    const { application, renderer, screen } = await mount(component, options, () => {
      if (!draw || drawPending) return;
      drawPending = true;
      queueMicrotask(() => {
        drawPending = false;
        draw?.();
      });
    });

    const { promise, resolve: stop, reject } = Promise.withResolvers<void>();
    const wasRaw = stdin.isRaw;
    const wasFlowing = stdin.readableFlowing;
    let lastFrame: string | undefined;

    draw = () => {
      try {
        const columns = Math.max(1, (stdout.columns || 80) - 1);
        const rows = stdout.rows || 24;
        const frame = screen.frame(columns, rows >= 3 ? rows - 2 : rows);
        if (rows >= 3) frame.push('', fitLine(KEY_HELP, columns));
        const rendered = frame.join('\r\n');
        if (rendered === lastFrame) return;
        stdout.write(CLEAR_FRAME + rendered);
        lastFrame = rendered;
      } catch (error) {
        reject(error);
      }
    };

    const onResize = () => {
      lastFrame = undefined;
      draw?.();
    };
    const onKey = (_: string, key: Key) => {
      if (!key) return;
      if (key.ctrl && (key.name === 'c' || key.name === 'd')) {
        stop();
        return;
      }
      if (key.ctrl || key.meta) return;
      switch (key.name) {
        case 'tab':
        case 'up':
        case 'down':
          screen.moveFocus(key.name === 'up' || (key.name === 'tab' && key.shift) ? -1 : 1);
          draw?.();
          break;
        case 'return':
        case 'enter':
        case 'space': {
          const button = screen.activeButton();
          try {
            if (button) renderer.click(button);
          } catch (error) {
            reject(error);
          }
          break;
        }
      }
    };

    let enteredScreen = false;
    try {
      emitKeypressEvents(stdin);
      stdin.setRawMode(true);
      stdin.on('keypress', onKey);
      stdin.once('end', stop);
      stdin.once('error', reject);
      stdout.once('error', reject);
      stdout.on('resize', onResize);
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      enteredScreen = true;
      stdout.write(ENTER_SCREEN);
      draw();
      stdin.resume();
      await promise;
    } finally {
      draw = undefined;
      stdin.off('keypress', onKey);
      stdin.off('end', stop);
      stdin.off('error', reject);
      stdout.off('error', reject);
      stdout.off('resize', onResize);
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
      try {
        stdin.setRawMode(wasRaw);
      } finally {
        if (!wasFlowing) stdin.pause();
        try {
          if (enteredScreen && !stdout.destroyed) stdout.write(EXIT_SCREEN);
        } finally {
          application.destroy();
        }
      }
    }
  } finally {
    running = false;
  }
}

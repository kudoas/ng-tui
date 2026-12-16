# @kudoas/ng-tui

`@kudoas/ng-tui` is an experimental renderer for Angular standalone components in a Node.js terminal. The demo uses Angular signals and templates to add tasks, track progress, and move completed tasks to the bottom of the list.

## Run the demo

`@kudoas/ng-tui` requires Node.js 26 or later and supports Angular 22.3.x. Use Bun 1.4.4 for development. [Angular version compatibility](https://angular.dev/reference/versions)

```sh
git clone --branch develop https://github.com/kudoas/ng-tui.git
cd ng-tui
bun install --frozen-lockfile
bun run demo
```

1. Type a title in **New task** and press `Enter` to add it. Use the left and right arrow keys to move the caret, `Backspace` to delete a character, or `Esc` to clear the draft.
2. Use `Tab` and `Shift+Tab` to move between controls. Press `Enter` or `Space` on a task to toggle it. **Reset all** restores the three sample tasks and clears the draft.
3. Use `Page Up` and `Page Down` to scroll. Press `Ctrl+C` to quit.

Run `bun run demo --plain` to print the initial screen as plain text. Run `bun run test` to build the project and run its tests.

## Use `@kudoas/ng-tui` in another Angular app

Place the repository and your Angular 22.3.x app in the same parent directory. Your app needs RxJS 7.8 or later in the 7.x series. After installing the dependencies above, run these commands from the `ng-tui` directory, replacing `my-app` with your app's directory name.

```sh
archive=$(npm pack --silent --pack-destination ..)
cd ../my-app
bun add "../$archive"
```

The `prepack` script builds the library. The archive name follows the pattern `kudoas-ng-tui-<version>.tgz`. In your app, create an entry point that runs your standalone component in the terminal.

```ts
import { runInTerminal } from '@kudoas/ng-tui';
import { App } from './app.js';

await runInTerminal(App);
```

Compile the entry point and component to ESM for Node.js with `ngc`, then run the compiled entry point with `node`. [Example compiler configuration](https://github.com/kudoas/ng-tui/blob/develop/tsconfig.json) · [Demo using `templateUrl`](https://github.com/kudoas/ng-tui/blob/develop/demo/task-list.ts)

`runInTerminal(App, options)` starts the app in the current terminal and resolves when the session ends. `renderToText(App, options)` returns the initial synchronous render as a string for pipes and tests. Both accept an optional `TuiOptions` object. Use `providers` to register services and `bindings` to pass Angular bindings such as `inputBinding()` to the root component.

## Supported features

The renderer lays out headings, paragraphs, lists, and inline text in rows. Paragraphs and list items wrap to the terminal width and reflow on resize. Angular's `@if`, `@for`, and `[hidden]` control which elements appear.

Use a single-line text input with `[value]` and `(input)`, a button with `(click)`, or a form with `(submit)`. Controls support `(keydown)`, `(focus)`, and `(blur)`. Focus skips hidden and disabled controls. [Task form example](https://github.com/kudoas/ng-tui/blob/develop/demo/task-list.html)

CSS, link navigation, Shadow DOM, components that manipulate the DOM directly, and browser-specific providers remain outside the renderer's scope.

See the [feature checklist](https://github.com/kudoas/ng-tui/blob/develop/TODO.md) and the [release guide](https://github.com/kudoas/ng-tui/blob/develop/RELEASING.md).

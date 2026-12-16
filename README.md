# @kudoas/ng-tui

`@kudoas/ng-tui` is an experimental renderer for Angular standalone components in a Node.js terminal. In the demo, toggling tasks with the keyboard updates the completion count and display order through Angular signals and templates.

## Run the demo

`@kudoas/ng-tui` requires Node.js 26 or later and supports Angular 22.3.x. Use Bun 1.4.4 for development. [Angular version compatibility](https://angular.dev/reference/versions)

```sh
git clone --branch develop https://github.com/kudoas/ng-tui.git
cd ng-tui
bun install --frozen-lockfile
bun run demo
```

Use `Tab`, `Shift+Tab`, or the up and down arrow keys to select a button. Press `Enter` or `Space` to activate it and `Ctrl+C` to quit.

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

The renderer lays out headings, paragraphs, lists, and inline text in rows based on their tags. It truncates lines that exceed the terminal width. It supports updates through `@if` and `@for`, the `[hidden]` binding, and `[disabled]` and `(click)` on `<button>` elements.

The current renderer has no support for forms, CSS, link navigation, Shadow DOM, components that manipulate the DOM directly, or browser-specific providers.

See the [feature checklist](https://github.com/kudoas/ng-tui/blob/develop/TODO.md) and the [release guide](https://github.com/kudoas/ng-tui/blob/develop/RELEASING.md).

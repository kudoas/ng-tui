# ng-tui

ng-tui is an experimental renderer for Angular standalone components in a Node.js terminal. In the demo, toggling tasks with the keyboard updates the completion count and display order through Angular signals and templates.

## Run the demo

Use Bun 1.4.4 for development and Node.js 22.22.3 or later in the 22.x series, 24.15.0 or later in the 24.x series, or Node.js 26.x to run the demo. ng-tui supports Angular 22.3.x. [Angular version compatibility](https://angular.dev/reference/versions)

```sh
git clone --branch develop https://github.com/kudoas/ng-tui.git
cd ng-tui
bun install --frozen-lockfile
bun run demo
```

Use `Tab`, `Shift+Tab`, or the up and down arrow keys to select a button. Press `Enter` or `Space` to activate it and `Ctrl+C` to quit.

Run `bun run demo --plain` to print the initial screen as plain text. Run `bun run test` to build the project and run its tests.

## Use ng-tui in another Angular app

Place this repository and your app in the same parent directory. From the `ng-tui` directory, build the library and write the package archive to the parent directory.

```sh
bun run build
npm pack --pack-destination ..
```

From your app's directory, run `bun add ../ng-tui-0.1.0.tgz`. Your app needs Angular 22.3.x and RxJS 7.8 or later in the 7.x series.

Create an entry point that runs your standalone component in the terminal.

```ts
import { runInTerminal } from 'ng-tui';
import { App } from './app.js';

await runInTerminal(App);
```

Compile the entry point and component to ESM for Node.js with `ngc`, then run the compiled entry point with `node`. [Example compiler configuration](./tsconfig.json) · [Demo using `templateUrl`](./demo/task-list.ts)

`runInTerminal(App, options)` starts the app in the current terminal and resolves when the session ends. `renderToText(App, options)` returns the initial synchronous render as a string for pipes and tests. Both accept an optional `TuiOptions` object. Use `providers` to register services and `bindings` to pass Angular bindings such as `inputBinding()` to the root component.

## Supported features

ng-tui lays out headings, paragraphs, lists, and inline text in rows based on their tags. It truncates lines that exceed the terminal width. It supports updates through `@if` and `@for`, the `[hidden]` binding, and `[disabled]` and `(click)` on `<button>` elements.

CSS, forms, link navigation, Shadow DOM, components that manipulate the DOM directly, and browser-specific providers fall outside the renderer's scope.

## Related Zenn article

The Zenn article “What Angular Native Reveals About Angular's Design” discusses how Angular can render to different targets. This project explores that design in a Node.js terminal. Angular dependency injection substitutes a terminal `RendererFactory2`, so template instructions update a terminal node tree through `Renderer2`. Pressing `Enter` or `Space` invokes the selected button's click handler, and the renderer redraws the tree after Angular runs change detection. [Read the Zenn article](https://zenn.dev/da1chi/articles/1473516340d375)

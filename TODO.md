# @kudoas/ng-tui checklist

## Minimum interactive features

The first goal is to let a user enter a task, submit it, and read the updated list in a small terminal. Today the [screen](./src/screen.ts) focuses buttons, the [renderer](./src/renderer.ts) listens for clicks, and the [key handler](./src/index.ts) maps keys to navigation and activation.

- [ ] **Edit a single-line text input.** Show the bound `[value]` and a visible caret. Type spaces, move with Left and Right, and delete a complete grapheme with Backspace. Verify that `(input)` exposes the updated value and a programmatic reset clears the field.
- [ ] **Move focus between fields and buttons.** Tab and Shift+Tab must skip hidden and disabled controls. Verify that `(focus)` and `(blur)` fire once per transition and that focus survives a keyed list reorder.
- [ ] **Handle keys in Angular templates.** Deliver `(keydown)` to the focused control. Verify that `preventDefault()` on Enter suppresses its default action and that removing a control detaches its handlers.
- [ ] **Submit a form.** After editing a field, pressing Enter or activating its submit button must fire `(submit)` exactly once with the current field value available to the handler. Test adding one task and resetting the input.
- [ ] **Keep long text readable.** Wrap paragraphs and list items by terminal column width. Resize a narrow terminal and verify that text reflows without splitting emoji or wide characters.
- [ ] **Scroll beyond the focused control.** Page Up and Page Down must reach the first and last rows of a long text-only view. Verify that Tab brings the next focused control into view after scrolling.

## First public package

- [ ] Choose a license and include its terms and package metadata.
- [ ] Confirm npm publishing rights for `@kudoas/ng-tui` and complete the [release setup](./RELEASING.md).
- [ ] Review the first Release Please PR and verify the published package in a fresh Angular app. Install it by name, type-check the entry point, and run the interactive demo on Node.js 26.

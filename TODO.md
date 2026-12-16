# @kudoas/ng-tui checklist

## Minimum interactive features

Use the [task list demo](./demo/task-list.html) to enter a task, submit it, and read the updated list in a small terminal.

- [x] **Edit a single-line text input.** Show the bound `[value]` and a visible caret. Type spaces, move with Left and Right, and delete a complete grapheme with Backspace. Verify that `(input)` exposes the updated value and a programmatic reset clears the field.
- [x] **Move focus between fields and buttons.** Tab and Shift+Tab must skip hidden and disabled controls. Verify that `(focus)` and `(blur)` fire once per transition and that focus survives a keyed list reorder.
- [x] **Handle keys in Angular templates.** Deliver `(keydown)` to the focused control. Verify that `preventDefault()` on Enter suppresses its default action and that removing a control detaches its handlers.
- [x] **Submit a form.** After editing a field, pressing Enter or activating its submit button must fire `(submit)` exactly once with the current field value available to the handler. Test adding one task and resetting the input.
- [x] **Keep long text readable.** Wrap paragraphs and list items by terminal column width. Resize a narrow terminal and verify that text reflows without splitting emoji or wide characters.
- [x] **Scroll beyond the focused control.** Page Up and Page Down must reach the first and last rows of a long text-only view. Verify that Tab brings the next focused control into view after scrolling.

## First public package

- [x] Include the [MIT license](./LICENSE) and set `license` to `MIT` in `package.json`.
- [ ] Confirm npm publishing rights for `@kudoas/ng-tui` and complete the [release setup](./RELEASING.md).
- [ ] Review the first Release Please PR and verify the published package in a fresh Angular app. Install it by name, type-check the entry point, and run the interactive demo on Node.js 26.

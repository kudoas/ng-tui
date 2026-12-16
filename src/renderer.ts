import { Renderer2, RendererFactory2, ViewEncapsulation, type RendererType2 } from '@angular/core';

type TerminalListener = (event: TerminalEvent) => boolean | void;

export class TerminalElement {
  readonly kind = 'element';
  readonly children: TerminalNode[] = [];
  readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, Set<TerminalListener>>();
  private text = '';
  caret = 0;
  parent: TerminalElement | null = null;
  hidden = false;
  disabled = false;

  constructor(readonly tagName: string) {}

  get isTextInput(): boolean {
    const type = this.attributes.get('type')?.toLowerCase();
    return this.tagName === 'input' && (!type || type === 'text' || type === 'search');
  }

  get isDisabled(): boolean {
    return this.disabled || this.attributes.has('disabled');
  }

  get value(): string {
    return this.text;
  }

  set value(value: string) {
    const text = value.replace(/[\r\n]/g, '');
    // An Angular binding can echo an edit. Keep the caret in place in that case.
    if (this.text === text) return;
    this.text = text;
    this.caret = text.length;
  }

  listen(type: string, listener: TerminalListener): () => void {
    const listeners = this.listeners.get(type) ?? new Set<TerminalListener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
    return () => listeners.delete(listener);
  }

  dispatch(type: string, key?: string): boolean {
    const event = new TerminalEvent(this, type, key);
    for (const listener of this.listeners.get(type) ?? []) {
      if (listener(event) === false) event.preventDefault();
    }
    return !event.defaultPrevented;
  }

  get form(): TerminalElement | null {
    let form = this.parent;
    while (form && form.tagName !== 'form') form = form.parent;
    return form;
  }

  get isSubmitButton(): boolean {
    const type = this.attributes.get('type')?.toLowerCase();
    return this.tagName === 'button' && (!type || type === 'submit');
  }
}

class TerminalCharacterData {
  parent: TerminalElement | null = null;

  constructor(readonly kind: 'text' | 'comment', public value: string) {}
}

type TerminalNode = TerminalElement | TerminalCharacterData;

class TerminalEvent {
  readonly detail = 0;
  defaultPrevented = false;

  constructor(
    readonly target: TerminalElement,
    readonly type: string,
    readonly key?: string,
  ) {}

  get currentTarget(): TerminalElement {
    return this.target;
  }

  preventDefault(): void {
    this.defaultPrevented = true;
  }
}

export class TerminalRenderer extends Renderer2 {
  readonly data = Object.create(null);
  readonly destroyNode = null;
  readonly root = new TerminalElement('tui-root');

  destroy(): void {
    // Angular calls this for individual component views. The renderer is shared by the app.
  }

  createElement(name: string, namespace?: string | null): TerminalElement {
    if (namespace) throw new Error(`Unsupported terminal namespace: ${namespace}`);
    return new TerminalElement(name.toLowerCase());
  }

  createComment(value: string): TerminalCharacterData {
    return new TerminalCharacterData('comment', value);
  }

  createText(value: string): TerminalCharacterData {
    return new TerminalCharacterData('text', value);
  }

  appendChild(parent: TerminalElement, child: TerminalNode): void {
    this.insertBefore(parent, child, null);
  }

  insertBefore(parent: TerminalElement, child: TerminalNode, before: TerminalNode | null): void {
    if (child === before) return;
    if (before && before.parent !== parent) throw new Error('The reference node is outside the parent.');
    if (child.parent) this.removeChild(child.parent, child);
    const index = before === null ? parent.children.length : parent.children.indexOf(before);
    parent.children.splice(index, 0, child);
    child.parent = parent;
  }

  removeChild(_parent: TerminalElement | null, child: TerminalNode): void {
    const parent = child.parent;
    if (!parent) return;
    const index = parent.children.indexOf(child);
    parent.children.splice(index, 1);
    child.parent = null;
  }

  selectRootElement(target: unknown, preserveContent = false): TerminalElement {
    if (target !== this.root.tagName) throw new Error('The Angular TUI host must be its terminal root.');
    if (!preserveContent) this.clearChildren(this.root);
    return this.root;
  }

  parentNode(node: TerminalNode): TerminalElement | null {
    return node.parent;
  }

  nextSibling(node: TerminalNode): TerminalNode | null {
    if (!node.parent) return null;
    const siblings = node.parent.children;
    return siblings[siblings.indexOf(node) + 1] ?? null;
  }

  setAttribute(element: TerminalElement, name: string, value: string): void {
    element.attributes.set(name, value);
    if (name === 'value') element.value = value;
  }

  removeAttribute(element: TerminalElement, name: string): void {
    element.attributes.delete(name);
    if (name === 'value') element.value = '';
  }

  // CSS and class bindings have no terminal layout semantics.
  addClass(): void {}
  removeClass(): void {}
  setStyle(): void {}
  removeStyle(): void {}

  setProperty(element: TerminalElement, name: string, value: unknown): void {
    switch (name) {
      case 'hidden':
      case 'disabled':
        element[name] = Boolean(value);
        break;
      case 'value':
        element.value = String(value ?? '');
        break;
      case 'type':
        this.setAttribute(element, name, String(value ?? ''));
        break;
      case 'textContent':
        this.clearChildren(element);
        if (value != null && value !== '') this.appendChild(element, this.createText(String(value)));
        break;
    }
  }

  setValue(node: TerminalCharacterData, value: string): void {
    node.value = value;
  }

  listen(target: unknown, eventName: string, callback: TerminalListener): () => void {
    if (!(target instanceof TerminalElement)) return () => {};
    if (eventName.startsWith('keydown.')) {
      const key = eventName.slice('keydown.'.length).toLowerCase();
      return target.listen('keydown', event => {
        if (event.key?.toLowerCase() === key) return callback(event);
      });
    }
    return target.listen(eventName, callback);
  }

  click(button: TerminalElement): void {
    if (button.isDisabled || !button.dispatch('click')) return;
    if (button.isSubmitButton) button.form?.dispatch('submit');
  }

  submitFrom(input: TerminalElement): void {
    const form = input.form;
    if (!form) return;
    const button = findSubmitButton(form);
    if (button) this.click(button);
    else form.dispatch('submit');
  }

  private clearChildren(element: TerminalElement): void {
    for (const child of element.children) child.parent = null;
    element.children.length = 0;
  }
}

function findSubmitButton(parent: TerminalElement): TerminalElement | undefined {
  for (const child of parent.children) {
    if (child.kind !== 'element' || child.tagName === 'form') continue;
    if (child.hidden || child.attributes.has('hidden')) continue;
    if (child.isSubmitButton) return child;
    const button = findSubmitButton(child);
    if (button) return button;
  }
}

export class TerminalRendererFactory extends RendererFactory2 {
  readonly renderer = new TerminalRenderer();

  constructor(private readonly onRender: () => void) {
    super();
  }

  createRenderer(_host: unknown, type: RendererType2 | null): TerminalRenderer {
    if (
      type?.encapsulation === ViewEncapsulation.ShadowDom ||
      type?.encapsulation === ViewEncapsulation.ExperimentalIsolatedShadowDom
    ) {
      throw new Error('ViewEncapsulation.ShadowDom is unavailable in the terminal.');
    }
    return this.renderer;
  }

  end(): void {
    this.onRender();
  }

  begin(): void {}

  whenRenderingDone(): Promise<void> {
    return Promise.resolve();
  }
}

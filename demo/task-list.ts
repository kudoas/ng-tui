import { Component, computed, input, output, signal } from '@angular/core';

interface Task {
  id: number;
  label: string;
  done: boolean;
}

const initialTasks: Task[] = [
  { id: 1, label: 'Render an Angular template', done: false },
  { id: 2, label: 'Toggle a task with the keyboard', done: false },
  { id: 3, label: 'Check signal updates', done: false },
];

@Component({
  selector: 'demo-task-button',
  template: `
    <button type="button" (click)="toggled.emit(task().id)">
      {{ task().done ? '✓' : '○' }} {{ task().label }}
    </button>
  `,
})
class TaskButton {
  readonly task = input.required<Task>();
  readonly toggled = output<number>();
}

@Component({
  selector: 'demo-task-list',
  imports: [TaskButton],
  templateUrl: './task-list.html',
})
export class TaskList {
  private nextId = initialTasks.length + 1;
  readonly draft = signal('');
  readonly title = computed(() => this.draft().trim());
  readonly tasks = signal(initialTasks);
  readonly doneCount = computed(() => this.tasks().filter(task => task.done).length);
  readonly canReset = computed(() =>
    this.draft().length > 0 || this.tasks().length > initialTasks.length || this.doneCount() > 0,
  );
  readonly orderedTasks = computed(() =>
    this.tasks().toSorted((left, right) => Number(left.done) - Number(right.done)),
  );

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.draft.set('');
  }

  addTask(event: Event): void {
    event.preventDefault();
    const label = this.title();
    if (!label) return;

    const task = { id: this.nextId++, label, done: false };
    this.tasks.update(tasks => [...tasks, task]);
    this.draft.set('');
  }

  toggle(id: number): void {
    this.tasks.update(tasks =>
      tasks.map(task => task.id === id ? { ...task, done: !task.done } : task),
    );
  }

  reset(): void {
    this.tasks.set(initialTasks);
    this.draft.set('');
  }
}

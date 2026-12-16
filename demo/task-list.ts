import { Component, computed, input, output, signal } from '@angular/core';

interface Task {
  id: number;
  label: string;
  done: boolean;
}

const initialTasks: Task[] = [
  { id: 1, label: 'Angular のテンプレートを表示する', done: false },
  { id: 2, label: 'キーボードでタスクを切り替える', done: false },
  { id: 3, label: 'Signal の更新を確認する', done: false },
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
  readonly tasks = signal(initialTasks);
  readonly doneCount = computed(() => this.tasks().filter(task => task.done).length);
  readonly orderedTasks = computed(() =>
    this.tasks().toSorted((left, right) => Number(left.done) - Number(right.done)),
  );

  toggle(id: number): void {
    this.tasks.update(tasks =>
      tasks.map(task => task.id === id ? { ...task, done: !task.done } : task),
    );
  }

  reset(): void {
    this.tasks.set(initialTasks);
  }
}

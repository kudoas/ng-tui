import { renderToText, runInTerminal } from '@kudoas/ng-tui';
import { TaskList } from './task-list.js';

if (process.argv.includes('--plain')) {
  console.log(await renderToText(TaskList));
} else {
  await runInTerminal(TaskList);
}

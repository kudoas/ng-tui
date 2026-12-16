import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import manifest from '../package.json' with { type: 'json' };

const consumer = mkdtempSync(join(tmpdir(), 'ng-tui-consumer-'));
const output = process.argv[2];

try {
  const archive = execFileSync('npm', ['pack', '--silent', '--pack-destination', consumer], {
    encoding: 'utf8',
  }).trim();

  // Build the demo outside the repository so imports resolve through the installed tarball.
  cpSync('demo', join(consumer, 'demo'), { recursive: true });
  copyFileSync('tsconfig.json', join(consumer, 'tsconfig.json'));
  const consumerManifest = {
    private: true,
    type: 'module',
    dependencies: { ...manifest.peerDependencies, [manifest.name]: 'file:./' + archive },
    devDependencies: manifest.devDependencies,
    scripts: { build: manifest.scripts.build },
  };
  writeFileSync(join(consumer, 'package.json'), JSON.stringify(consumerManifest));
  const options = { cwd: consumer, stdio: 'inherit' };
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], options);
  execFileSync('npm', ['run', 'build'], options);
  const text = execFileSync(process.execPath, ['dist/demo/main.js', '--plain'], {
    cwd: consumer,
    encoding: 'utf8',
  });
  assert.match(text, /0 \/ 3 complete/);
  if (output) copyFileSync(join(consumer, archive), output);
  console.log(`Verified ${archive} in a standalone Angular app.`);
} finally {
  rmSync(consumer, { recursive: true, force: true });
}

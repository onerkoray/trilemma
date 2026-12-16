import test from 'node:test';
import { execFileSync } from 'node:child_process';

test('publication index includes all reading sources and matches current navigation', () => {
  execFileSync(process.execPath, ['scripts/publications.mjs', '--check']);
});

/** Called by `npm run test:database` once the local Firebase emulators are running. */
import { spawn } from 'node:child_process';
import { runServer } from './run-server.mjs';

// Two servers, because both the old and the new one answer for a moment whenever an update is published.
const servers = await Promise.all([runServer(5001), runServer(5002)]);
const tests = spawn(process.execPath, ['scripts/test.mjs', '--config', 'vitest.database.config.ts'], { stdio: 'inherit' });
tests.on('exit', (code) => {
  servers.forEach((server) => server.kill());
  process.exit(code ?? 1);
});

/**
 * Runs the server function the way production does: one process answering many requests at once.
 * (The Firebase functions emulator starts a process per simultaneous request instead.)
 * Use only inside `firebase emulators:exec`, so that it can never reach the live database.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Start this through the Firebase emulators.');

export async function runServer(port) {
  const folder = path.resolve('functions');
  const framework = path.join(folder, 'node_modules/@google-cloud/functions-framework/build/src/main.js');
  const server = spawn(process.execPath, [framework, '--target=chullaFestival', `--port=${port}`], {
    cwd: folder,
    env: { ...process.env, LOG_EXECUTION_ID: 'false' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return server;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  server.kill();
  throw new Error('The server function did not start.');
}

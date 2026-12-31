// Vitest fails to start on Windows when the working directory has a lower-case
// drive letter, as VS Code terminals often do. Start it from the upper-case path.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitest = path.join(root, 'node_modules', 'vitest', 'vitest.mjs');
const { status } = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
process.exit(status ?? 1);

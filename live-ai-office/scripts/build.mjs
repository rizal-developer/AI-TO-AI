import { execFileSync } from 'node:child_process';
import fsSync from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const nodeBin = process.execPath;
const tscBin = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const distIndex = path.join(root, 'dist', 'index.html');

if (!fsSync.existsSync(tscBin) || !fsSync.existsSync(viteBin)) {
  if (fsSync.existsSync(distIndex)) {
    console.log('DevDependencies build dilewati karena dist/index.html sudah tersedia.');
    process.exit(0);
  }
  console.error('TypeScript atau Vite belum terpasang. Jalankan "npm install" terlebih dahulu.');
  process.exit(1);
}

const runNode = (args) => {
  execFileSync(nodeBin, args, {
    cwd: root,
    stdio: 'inherit',
  });
};

runNode([tscBin, '--noEmit']);
runNode([viteBin, 'build']);

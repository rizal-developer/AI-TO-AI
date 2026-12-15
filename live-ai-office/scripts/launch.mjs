import { spawn, spawnSync } from 'node:child_process';
import fsSync from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const noOpen = args.includes('--no-open') || process.env.NO_OPEN === '1' || process.env.NO_OPEN === 'true';

function ensureDependencies() {
  const expressDir = path.join(root, 'node_modules', 'express');
  const threeDir = path.join(root, 'node_modules', 'three');
  if (fsSync.existsSync(expressDir) && fsSync.existsSync(threeDir)) return;

  console.log('[Live AI Office] Menginstall dependensi Node.js (npm install)...');
  const res = spawnSync('npm install --no-audit --no-fund', {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });
  if (res.status !== 0) {
    throw new Error(`npm install gagal dengan exit code ${res.status ?? 1}`);
  }
}

function ensureBuild() {
  const distHtml = path.join(root, 'dist', 'index.html');
  if (fsSync.existsSync(distHtml)) return;

  console.log('[Live AI Office] Membangun frontend produksi (vite build)...');
  const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], {
    cwd: root,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    throw new Error(`Build frontend gagal dengan exit code ${res.status ?? 1}`);
  }
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      const child = spawn('cmd.exe', ['/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    }
  } catch {
    console.log(`[Live AI Office] Buka URL berikut secara manual di browser: ${url}`);
  }
}

async function main() {
  ensureDependencies();
  ensureBuild();

  const { startServer } = await import('../server/index.js');
  const { url, port, server } = await startServer();

  let healthOk = false;
  try {
    const res = await fetch(`${url}/api/health`);
    if (res.ok) {
      const json = await res.json();
      healthOk = Boolean(json?.ok);
    }
  } catch {
    healthOk = false;
  }

  console.log('');
  console.log('===============================================================');
  console.log('  Ruang AI · Cozy 3D Live AI Office SIAP DIPAKAI');
  console.log(`  URL Lokal : ${url}`);
  console.log(`  Port Aktif: ${port}`);
  console.log(`  Health API: ${healthOk ? 'OK (siap)' : 'Checking'}`);
  console.log('  Tekan Ctrl+C untuk menghentikan server lokal.');
  console.log('===============================================================');
  console.log('');

  if (!noOpen) {
    openBrowser(url);
  }

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[Live AI Office] Gagal menjalankan aplikasi:', err);
  process.exit(1);
});

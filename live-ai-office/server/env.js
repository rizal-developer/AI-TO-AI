import fsSync from 'node:fs';
import path from 'node:path';

function parseEnvContent(rawText) {
  const entries = [];
  for (const line of rawText.replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    entries.push([key, value]);
  }
  return entries;
}

/**
 * Loads .env from repo root (and optional parent directory) without overriding existing OS env vars.
 */
export function loadEnvFiles(baseDir = path.resolve(import.meta.dirname, '..')) {
  const candidates = [path.join(baseDir, '.env'), path.join(path.resolve(baseDir, '..'), '.env')];
  for (const filePath of candidates) {
    if (!fsSync.existsSync(filePath)) continue;
    try {
      const raw = fsSync.readFileSync(filePath, 'utf8');
      for (const [key, value] of parseEnvContent(raw)) {
        if (process.env[key] === undefined || process.env[key] === '') {
          process.env[key] = value;
        }
      }
    } catch {
      // Ignore unreadable optional .env file
    }
  }
}

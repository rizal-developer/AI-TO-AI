import express from 'express';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadEnvFiles } from './env.js';
import {
  DEFAULT_WORKSPACE_ROOT,
  SELF_PROJECT_NAME,
  appendEventJsonl,
  isValidProjectName,
  listProjects,
  loadProjectState,
  resolveSafeProjectDir,
} from './workspace.js';
import { getActiveRunId, isRunActive, runLiveCollaboration } from './geminiRunner.js';

loadEnvFiles();

const ALLOWED_AGENTS = new Set(['mandor', 'developer', 'auditor', 'qa']);
const ALLOWED_TYPES = new Set([
  'task_dispatch',
  'code_submit',
  'audit_feedback',
  'revision_request',
  'revision_submit',
  'audit_pass',
  'qa_pass',
  'qa_fail',
  'error',
]);

export function createApp({ workspaceRoot = DEFAULT_WORKSPACE_ROOT } = {}) {
  const app = express();
  const sseClients = new Map(); // projectName -> Set<res>

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '256kb' }));

  const broadcastToProject = (projectName, eventName, payload) => {
    const clients = sseClients.get(projectName);
    if (!clients || clients.size === 0) return;
    const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of clients) {
      if (res.writable && !res.writableEnded) {
        try {
          res.write(serialized);
        } catch {
          clients.delete(res);
        }
      } else {
        clients.delete(res);
      }
    }
  };

  // Watchers per active SSE project
  const projectWatchers = new Map();

  const ensureWatcher = (projectName) => {
    if (projectWatchers.has(projectName)) return;
    let projectDir;
    try {
      projectDir = resolveSafeProjectDir(workspaceRoot, projectName);
    } catch {
      return;
    }
    if (!fsSync.existsSync(projectDir)) return;

    let debounceTimer = null;
    const watcher = fsSync.watch(projectDir, (_eventType, filename) => {
      if (
        filename &&
        !['TASKS.md', 'AUDIT_LOG.md', 'SPEC.md', 'office-events.jsonl'].includes(filename)
      ) {
        return;
      }
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        try {
          const state = await loadProjectState(workspaceRoot, projectName);
          broadcastToProject(projectName, 'state', state);
        } catch {
          // Ignore transient read error during file write
        }
      }, 220);
    });

    projectWatchers.set(projectName, { watcher, getTimer: () => debounceTimer });
  };

  const cleanupWatcherIfUnused = (projectName) => {
    const clients = sseClients.get(projectName);
    if (clients && clients.size > 0) return;
    const entry = projectWatchers.get(projectName);
    if (entry) {
      const timer = entry.getTimer();
      if (timer) clearTimeout(timer);
      entry.watcher.close();
      projectWatchers.delete(projectName);
    }
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'live-ai-office',
      defaultProject: SELF_PROJECT_NAME,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
      liveRunActive: isRunActive(),
      activeRunId: getActiveRunId(),
      workspaceRoot,
      now: new Date().toISOString(),
    });
  });

  app.get('/api/projects', async (_req, res) => {
    try {
      const projects = await listProjects(workspaceRoot);
      res.json({ projects });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memuat daftar proyek.' });
    }
  });

  app.get('/api/project/:name/state', async (req, res) => {
    const { name } = req.params;
    if (!isValidProjectName(name)) {
      res.status(400).json({ error: 'Nama proyek tidak valid.' });
      return;
    }
    try {
      const state = await loadProjectState(workspaceRoot, name);
      res.json(state);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca proyek.';
      res.status(/tidak ditemukan/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  const resolveExistingProjectName = (requestedName) => {
    const candidate = typeof requestedName === 'string' && requestedName.trim() ? requestedName.trim() : SELF_PROJECT_NAME;
    if (!isValidProjectName(candidate)) return candidate;
    try {
      const dir = resolveSafeProjectDir(workspaceRoot, candidate);
      if (!fsSync.existsSync(dir) && candidate === 'live-ai-office') {
        const selfDir = resolveSafeProjectDir(workspaceRoot, SELF_PROJECT_NAME);
        if (fsSync.existsSync(selfDir)) return SELF_PROJECT_NAME;
      }
    } catch {
      return candidate;
    }
    return candidate;
  };

  app.get('/api/stream', async (req, res) => {
    const projectName = resolveExistingProjectName(req.query.project);
    if (!isValidProjectName(projectName)) {
      res.status(400).json({ error: 'Nama proyek tidak valid.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    if (!sseClients.has(projectName)) {
      sseClients.set(projectName, new Set());
    }
    sseClients.get(projectName).add(res);
    ensureWatcher(projectName);

    try {
      const initialState = await loadProjectState(workspaceRoot, projectName);
      res.write(`event: state\ndata: ${JSON.stringify(initialState)}\n\n`);
    } catch (err) {
      res.write(
        `event: error\ndata: ${JSON.stringify({ message: err instanceof Error ? err.message : 'Error loading state' })}\n\n`
      );
    }

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(`: ping ${Date.now()}\n\n`);
      }
    }, 20_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      const clients = sseClients.get(projectName);
      if (clients) {
        clients.delete(res);
        if (clients.size === 0) {
          sseClients.delete(projectName);
        }
      }
      cleanupWatcherIfUnused(projectName);
    });
  });

  app.post('/api/events', async (req, res) => {
    const { project, from, to, type, title, message, rawDetail = '', severity = 'info', round = 1, model = '', taskRef = '' } =
      req.body || {};

    if (!isValidProjectName(project)) {
      res.status(400).json({ error: 'Field project tidak valid.' });
      return;
    }
    if (!ALLOWED_AGENTS.has(from) || !ALLOWED_AGENTS.has(to)) {
      res.status(400).json({ error: 'Field from/to harus salah satu dari mandor, developer, auditor, qa.' });
      return;
    }
    if (!ALLOWED_TYPES.has(type)) {
      res.status(400).json({ error: 'Tipe event tidak valid.' });
      return;
    }
    if (typeof title !== 'string' || !title.trim() || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Field title dan message wajib diisi.' });
      return;
    }

    try {
      const projectDir = resolveSafeProjectDir(workspaceRoot, project);
      const eventsPath = path.join(projectDir, 'office-events.jsonl');
      const saved = await appendEventJsonl(eventsPath, {
        project,
        from,
        to,
        type,
        title: title.trim(),
        message: message.trim(),
        rawDetail: typeof rawDetail === 'string' ? rawDetail : '',
        severity,
        round: Number(round) || 1,
        model: String(model || ''),
        taskRef: String(taskRef || ''),
      });
      broadcastToProject(project, 'event', saved);
      const updatedState = await loadProjectState(workspaceRoot, project);
      broadcastToProject(project, 'state', updatedState);
      res.status(201).json({ event: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan event.' });
    }
  });

  app.post('/api/live-run', async (req, res) => {
    if (isRunActive()) {
      res.status(409).json({
        error: 'Sesi Live AI-to-AI sedang berjalan. Mohon tunggu hingga selesai.',
        activeRunId: getActiveRunId(),
      });
      return;
    }

    const rawProject = req.body?.project;
    const project = resolveExistingProjectName(rawProject);
    const { taskPrompt, sampleCode, model = 'gemini-3.5-flash' } = req.body || {};
    if (!isValidProjectName(project)) {
      res.status(400).json({ error: 'Nama proyek tidak valid.' });
      return;
    }
    if (typeof taskPrompt !== 'string' || !taskPrompt.trim() || typeof sampleCode !== 'string' || !sampleCode.trim()) {
      res.status(400).json({ error: 'taskPrompt dan sampleCode wajib diisi.' });
      return;
    }

    let projectDir;
    try {
      projectDir = resolveSafeProjectDir(workspaceRoot, project);
      if (!fsSync.existsSync(projectDir)) {
        res.status(404).json({ error: `Proyek tidak ditemukan: ${project}` });
        return;
      }
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Proyek tidak valid.' });
      return;
    }

    const runId = `run-${crypto.randomBytes(4).toString('hex')}`;

    // Start asynchronously so client sees live handoffs stream step-by-step
    runLiveCollaboration({
      runId,
      projectDir,
      projectName: project,
      taskPrompt,
      sampleCode,
      model,
      emitEvent: async (ev) => {
        broadcastToProject(project, 'event', ev);
        try {
          const state = await loadProjectState(workspaceRoot, project);
          broadcastToProject(project, 'state', state);
        } catch {
          // Ignore transient read error
        }
      },
    }).catch((err) => {
      console.error('[LiveRun] Unhandled error during collaboration execution:', err);
    });

    res.status(202).json({ accepted: true, runId, project });
  });

  // Serve production frontend if built
  const distDir = path.resolve(import.meta.dirname, '..', 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (fsSync.existsSync(indexHtmlPath)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  return app;
}

export async function startServer({ host = '127.0.0.1', port, workspaceRoot = DEFAULT_WORKSPACE_ROOT } = {}) {
  const hasExplicitPort = port !== undefined || Boolean(process.env.PORT && String(process.env.PORT).trim());
  const startPort = Number(port ?? process.env.PORT ?? 3030);
  const maxPort = hasExplicitPort ? startPort : 3045;
  const app = createApp({ workspaceRoot });

  for (let candidatePort = startPort; candidatePort <= maxPort; candidatePort += 1) {
    try {
      const server = await new Promise((resolve, reject) => {
        const srv = app.listen(candidatePort, host, () => resolve(srv));
        srv.once('error', (err) => reject(err));
      });
      const url = `http://${host}:${candidatePort}`;
      return { server, host, port: candidatePort, url };
    } catch (err) {
      if (err && err.code === 'EADDRINUSE' && candidatePort < maxPort) {
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Tidak ada port tersedia antara ${startPort}-${maxPort}.`);
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isEntrypoint) {
  startServer()
    .then(({ url }) => {
      console.log(`Live AI Office 3D server berjalan di ${url}`);
    })
    .catch((err) => {
      console.error('Gagal menjalankan Live AI Office 3D server:', err);
      process.exit(1);
    });
}

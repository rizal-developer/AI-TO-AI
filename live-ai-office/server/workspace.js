import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const DEFAULT_WORKSPACE_ROOT = path.resolve(
  process.env.WORKSPACE_ROOT || path.resolve(import.meta.dirname, '..', '..')
);

export const SELF_PROJECT_DIR = path.resolve(import.meta.dirname, '..');
const rawSelfName = path.basename(SELF_PROJECT_DIR);
export const SELF_PROJECT_NAME =
  typeof rawSelfName === 'string' &&
  !rawSelfName.startsWith('.') &&
  /^[a-zA-Z0-9._-]+$/.test(rawSelfName)
    ? rawSelfName
    : 'live-ai-office';

export const AGENT_PROFILES = {
  mandor: {
    id: 'mandor',
    name: 'Agen A · Mandor',
    role: 'Project Manager & Spec Lead',
    skill: 'goal-to-spec-mandor',
    defaultModel: 'Antigravity Coordinator',
    color: '#06b6d4',
    zone: 'meja-mandor',
  },
  developer: {
    id: 'developer',
    name: 'Agen B · Developer',
    role: 'Frontend & Systems Builder',
    skill: 'modern-web-builder',
    defaultModel: 'Antigravity Builder',
    color: '#3b82f6',
    zone: 'meja-dev',
  },
  auditor: {
    id: 'auditor',
    name: 'Agen C · Gemini Auditor',
    role: 'Senior Code & Security Reviewer',
    skill: 'pal:codereview',
    defaultModel: 'gemini-3.5-flash',
    color: '#a855f7',
    zone: 'meja-auditor',
  },
  qa: {
    id: 'qa',
    name: 'Agen D · Playwright QA',
    role: 'Browser & Console Verifier',
    skill: 'playwright',
    defaultModel: 'Chromium Headless',
    color: '#10b981',
    zone: 'meja-qa',
  },
};

const BLOCKED_PROJECT_NAMES = new Set(['.', '..', '.git', 'node_modules', '_backup', '.playwright-mcp']);

/**
 * Validates a project folder name to prevent path traversal and hidden system folders.
 */
export function isValidProjectName(name) {
  if (typeof name !== 'string' || !name.trim()) return false;
  if (name.startsWith('.')) return false;
  if (BLOCKED_PROJECT_NAMES.has(name)) return false;
  if (name.includes('..') || name.includes('/') || name.includes('\\')) return false;
  return /^[a-zA-Z0-9._-]+$/.test(name);
}

/**
 * Resolves a project directory safely inside the configured workspace root.
 */
export function resolveSafeProjectDir(root, name) {
  if (!isValidProjectName(name)) {
    throw new Error(`Nama proyek tidak valid: ${name}`);
  }
  const resolvedRoot = path.resolve(root);
  const candidate = path.resolve(resolvedRoot, name);
  const rootPrefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : `${resolvedRoot}${path.sep}`;
  if (!candidate.startsWith(rootPrefix)) {
    throw new Error(`Akses path di luar workspace ditolak: ${name}`);
  }
  return candidate;
}

/**
 * Parses TASKS.md checkbox items into structured tasks.
 */
export function parseTasksMarkdown(content) {
  if (!content || typeof content !== 'string') return [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const tasks = [];
  let index = 1;

  for (const line of lines) {
    const match = line.match(/^\s*[-*]\s*\[(x|X| )\]\s+(.+)$/);
    if (!match) continue;
    const done = match[1].toLowerCase() === 'x';
    const rawTitle = match[2].trim();
    const cleanTitle = rawTitle.replace(/\*\*/g, '');
    tasks.push({
      id: `task-${index}`,
      title: cleanTitle,
      done,
      raw: line.trim(),
    });
    index += 1;
  }

  return tasks;
}

function stripOuterFence(blockText) {
  const trimmed = blockText.trim();
  const lines = trimmed.split('\n');
  if (lines.length >= 2 && lines[0].startsWith('```') && lines[lines.length - 1].trim() === '```') {
    return lines.slice(1, -1).join('\n').trim();
  }
  return trimmed;
}

function extractSectionsByH3(block) {
  const sections = {};
  const lines = block.split('\n');
  let currentKey = null;
  let buffer = [];

  const flush = () => {
    if (currentKey) {
      sections[currentKey] = buffer.join('\n').trim();
    }
  };

  for (const line of lines) {
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      flush();
      currentKey = h3[1].trim();
      buffer = [];
    } else if (/^---\s*$/.test(line.trim())) {
      flush();
      currentKey = null;
      buffer = [];
    } else if (currentKey) {
      buffer.push(line);
    }
  }
  flush();
  return sections;
}

function parseMetaField(block, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^[-*]\\s+\\*\\*${escaped}:\\*\\*\\s*(.+)$`, 'm');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

function parseSeverityCounts(statusText) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  if (!statusText) return counts;
  const crit = statusText.match(/(\d+)\s*Critical/i);
  const high = statusText.match(/(\d+)\s*High/i);
  const med = statusText.match(/(\d+)\s*Medium/i);
  const low = statusText.match(/(\d+)\s*Low/i);
  if (crit) counts.critical = Number(crit[1]);
  if (high) counts.high = Number(high[1]);
  if (med) counts.medium = Number(med[1]);
  if (low) counts.low = Number(low[1]);
  return counts;
}

function parsePlaywrightErrors(pwStatus) {
  if (!pwStatus) return 0;
  const m = pwStatus.match(/(\d+)\s*error/i);
  return m ? Number(m[1]) : 0;
}

/**
 * Parses AUDIT_LOG.md into structured audit rounds preserving raw Gemini feedback.
 */
export function parseAuditLogMarkdown(content) {
  if (!content || typeof content !== 'string') return [];
  const normalized = content.replace(/\r\n/g, '\n');
  const parts = normalized.split(/^##\s+/m).slice(1);
  const rounds = [];

  for (let i = 0; i < parts.length; i += 1) {
    const chunk = parts[i];
    const firstNewline = chunk.indexOf('\n');
    const heading = (firstNewline === -1 ? chunk : chunk.slice(0, firstNewline)).trim();
    const body = firstNewline === -1 ? '' : chunk.slice(firstNewline + 1);

    const timestamp = parseMetaField(body, 'Waktu Audit');
    const modelRaw = parseMetaField(body, 'Model Auditor');
    const modelMatch = modelRaw.match(/`([^`]+)`/);
    const model = modelMatch ? modelMatch[1] : modelRaw || 'gemini-3.5-flash';

    const contRaw = parseMetaField(body, 'Continuation ID');
    const contMatch = contRaw.match(/`([^`]+)`/);
    const continuationId = contMatch ? contMatch[1] : contRaw;

    const statusGemini = parseMetaField(body, 'Status Audit Gemini');
    const statusPlaywright = parseMetaField(body, 'Status Console Playwright');
    const severity = parseSeverityCounts(statusGemini);
    const playwrightErrors = parsePlaywrightErrors(statusPlaywright);

    const roundMatch = heading.match(/Putaran\s+(\d+)/i);
    const roundNumber = roundMatch ? Number(roundMatch[1]) : i + 1;

    const sections = extractSectionsByH3(body);
    let rawGeminiFeedback = '';
    let rawPlaywrightOutput = '';
    const followUps = [];

    for (const [secTitle, secBody] of Object.entries(sections)) {
      if (/Feedback Mentah Gemini/i.test(secTitle)) {
        rawGeminiFeedback = stripOuterFence(secBody);
      } else if (/Playwright/i.test(secTitle)) {
        rawPlaywrightOutput = stripOuterFence(secBody);
      } else if (/Tindak Lanjut/i.test(secTitle)) {
        for (const line of secBody.split('\n')) {
          const trimmed = line.trim();
          if (trimmed.startsWith('- ') || /^\d+\./.test(trimmed)) {
            followUps.push(trimmed.replace(/^-\s*/, ''));
          }
        }
      }
    }

    rounds.push({
      id: `round-${i + 1}`,
      heading,
      roundNumber,
      timestamp,
      model,
      continuationId,
      statusGemini,
      statusPlaywright,
      severity,
      playwrightErrors,
      rawGeminiFeedback,
      rawPlaywrightOutput,
      followUps,
    });
  }

  return rounds;
}

/**
 * Reads an office-events.jsonl file safely, skipping malformed lines.
 */
export async function readEventsJsonl(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const events = [];
    for (const line of raw.replace(/\r\n/g, '\n').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          events.push(parsed);
        }
      } catch {
        // Ignore corrupted JSONL line rather than crashing dashboard
      }
    }
    return events;
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
}

/**
 * Appends a single structured event to office-events.jsonl atomically.
 */
export async function appendEventJsonl(filePath, event) {
  const enriched = {
    id: event.id || crypto.randomUUID(),
    ts: event.ts || new Date().toISOString(),
    ...event,
  };
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.appendFile(filePath, `${JSON.stringify(enriched)}\n`, 'utf8');
  return enriched;
}

/**
 * Synthesizes transparent inter-agent collaboration events from TASKS.md & AUDIT_LOG.md
 * when a project does not yet have an office-events.jsonl trace.
 */
export function synthesizeEventsFromProject(projectName, tasks = [], audits = [], specText = '') {
  const events = [];
  const baseTime = Date.now() - Math.max(1, audits.length + 2) * 60_000;
  let step = 0;

  const nextTs = () => new Date(baseTime + step++ * 15_000).toISOString();

  const taskSummary =
    tasks.length > 0
      ? tasks.map((t) => `${t.done ? '[x]' : '[ ]'} ${t.title}`).join('\n')
      : `Implementasi proyek ${projectName}`;

  events.push({
    id: `${projectName}-ev-1`,
    ts: nextTs(),
    project: projectName,
    from: 'mandor',
    to: 'developer',
    type: 'task_dispatch',
    title: 'Mandor mengirim spesifikasi & daftar tugas ke Developer',
    message:
      tasks.length > 0
        ? `Agen A (Mandor) mengunci ruang lingkup ${tasks.length} tugas dan meneruskannya ke Agen B (Developer) untuk mulai dikerjakan.`
        : `Agen A (Mandor) menyerahkan spesifikasi proyek "${projectName}" ke Agen B (Developer).`,
    rawDetail: specText ? specText.slice(0, 1200) : taskSummary,
    severity: 'info',
    round: 1,
    model: AGENT_PROFILES.mandor.defaultModel,
    taskRef: tasks[0]?.title || projectName,
  });

  if (audits.length === 0) {
    events.push({
      id: `${projectName}-ev-2`,
      ts: nextTs(),
      project: projectName,
      from: 'developer',
      to: 'auditor',
      type: 'code_submit',
      title: 'Developer menyiapkan implementasi awal untuk diaudit',
      message: `Agen B (Developer) menyelesaikan draf kode proyek "${projectName}" dan mengirimkannya ke Agen C (Gemini Auditor).`,
      rawDetail: taskSummary,
      severity: 'info',
      round: 1,
      model: AGENT_PROFILES.developer.defaultModel,
      taskRef: tasks[0]?.title || projectName,
    });
    return events;
  }

  for (const round of audits) {
    const hasIssues =
      round.severity.critical > 0 || round.severity.high > 0 || round.playwrightErrors > 0;

    events.push({
      id: `${projectName}-r${round.roundNumber}-submit`,
      ts: nextTs(),
      project: projectName,
      from: 'developer',
      to: 'auditor',
      type: round.roundNumber > 1 ? 'revision_submit' : 'code_submit',
      title:
        round.roundNumber > 1
          ? `Developer mengirim revisi Putaran ${round.roundNumber} ke Gemini Auditor`
          : `Developer mengirim kode Putaran ${round.roundNumber} ke Gemini Auditor`,
      message:
        round.roundNumber > 1
          ? `Agen B (Developer) menerapkan perbaikan dari kritik sebelumnya dan mengirimkan ulang kode ke Agen C untuk verifikasi Putaran ${round.roundNumber}.`
          : `Agen B (Developer) mengirimkan implementasi awal ke Agen C (Gemini Auditor via PAL) untuk audit keamanan, logika, dan standar SPEC.md.`,
      rawDetail: round.followUps.length > 0 ? round.followUps.join('\n') : taskSummary,
      severity: 'info',
      round: round.roundNumber,
      model: AGENT_PROFILES.developer.defaultModel,
      taskRef: round.heading,
    });

    events.push({
      id: `${projectName}-r${round.roundNumber}-audit`,
      ts: nextTs(),
      project: projectName,
      from: 'auditor',
      to: hasIssues ? 'developer' : 'qa',
      type: hasIssues ? 'revision_request' : 'audit_pass',
      title: hasIssues
        ? `Gemini Auditor menemukan ${round.severity.critical} Critical, ${round.severity.high} High → Kembalikan ke Developer`
        : `Gemini Auditor menyatakan Putaran ${round.roundNumber} LOLOS → Teruskan ke Playwright QA`,
      message: hasIssues
        ? `Agen C (${round.model}) membedah kode dan mengirim kritik perbaikan langsung ke Agen B: ditemukan ${round.severity.critical} temuan Critical & ${round.severity.high} High.`
        : `Agen C (${round.model}) memverifikasi bahwa seluruh temuan kritis telah beres (${round.statusGemini}). Kode diteruskan ke Agen D (Playwright QA).`,
      rawDetail: round.rawGeminiFeedback || round.statusGemini,
      severity: round.severity.critical > 0 ? 'critical' : hasIssues ? 'high' : 'pass',
      round: round.roundNumber,
      model: round.model,
      taskRef: round.heading,
    });

    if (round.statusPlaywright || round.rawPlaywrightOutput) {
      const pwErr = round.playwrightErrors > 0;
      events.push({
        id: `${projectName}-r${round.roundNumber}-qa`,
        ts: nextTs(),
        project: projectName,
        from: 'qa',
        to: pwErr ? 'developer' : 'mandor',
        type: pwErr ? 'qa_fail' : 'qa_pass',
        title: pwErr
          ? `Playwright QA mendeteksi ${round.playwrightErrors} console error → Lapor ke Developer`
          : `Playwright QA mengonfirmasi 0 console error → Lapor Selesai ke Mandor`,
        message: pwErr
          ? `Agen D (Playwright) membuka aplikasi di Chromium dan menemukan ${round.playwrightErrors} error di console browser.`
          : `Agen D (Playwright) menguji tampilan dan interaksi browser dengan hasil ${round.statusPlaywright || '0 error, 0 warnings'}. Hasil akhir dilaporkan ke Agen A (Mandor).`,
        rawDetail: round.rawPlaywrightOutput || round.statusPlaywright,
        severity: pwErr ? 'high' : 'pass',
        round: round.roundNumber,
        model: AGENT_PROFILES.qa.defaultModel,
        taskRef: round.heading,
      });
    }
  }

  return events;
}

/**
 * Derives live status, active task bubble, and counters for each of the 4 office agents.
 */
export function deriveAgentsState(events = [], tasks = [], audits = []) {
  const stateMap = {};
  for (const [id, profile] of Object.entries(AGENT_PROFILES)) {
    stateMap[id] = {
      ...profile,
      status: 'idle',
      currentAction: 'Menunggu instruksi atau tugas baru di meja kerja.',
      lastPeer: null,
      sentCount: 0,
      receivedCount: 0,
      activeModel: profile.defaultModel,
      lastEventAt: null,
    };
  }

  for (const ev of events) {
    if (ev.from && stateMap[ev.from]) {
      stateMap[ev.from].sentCount += 1;
      stateMap[ev.from].lastPeer = ev.to || null;
      stateMap[ev.from].lastEventAt = ev.ts || null;
      if (ev.model && ev.from === 'auditor') {
        stateMap[ev.from].activeModel = ev.model;
      }
    }
    if (ev.to && stateMap[ev.to]) {
      stateMap[ev.to].receivedCount += 1;
      stateMap[ev.to].lastPeer = ev.from || null;
      stateMap[ev.to].lastEventAt = ev.ts || null;
    }
  }

  const latest = events[events.length - 1];
  if (latest) {
    if (latest.type === 'task_dispatch' && stateMap.developer) {
      stateMap.mandor.status = 'meeting';
      stateMap.mandor.currentAction = latest.title;
      stateMap.developer.status = 'working';
      stateMap.developer.currentAction = `Mengerjakan: ${latest.taskRef || latest.title}`;
    } else if ((latest.type === 'code_submit' || latest.type === 'revision_submit') && stateMap.auditor) {
      stateMap.developer.status = 'idle';
      stateMap.developer.currentAction = 'Menunggu hasil audit kode dari Agen C.';
      stateMap.auditor.status = 'reviewing';
      stateMap.auditor.currentAction = `Mengaudit kode (${latest.model || 'Gemini'})...`;
    } else if ((latest.type === 'revision_request' || latest.type === 'qa_fail') && stateMap.developer) {
      stateMap[latest.from].status = 'meeting';
      stateMap[latest.from].currentAction = latest.title;
      stateMap.developer.status = 'revising';
      stateMap.developer.currentAction = `Merevisi kode berdasarkan feedback ${latest.from === 'auditor' ? 'Gemini' : 'Playwright'}.`;
    } else if (latest.type === 'audit_pass' && stateMap.qa) {
      stateMap.auditor.status = 'idle';
      stateMap.auditor.currentAction = 'Audit lolos! Menunggu sesi review berikutnya.';
      stateMap.qa.status = 'testing';
      stateMap.qa.currentAction = 'Menjalankan verifikasi otomatis & browser console.';
    } else if (latest.type === 'qa_pass') {
      stateMap.qa.status = 'idle';
      stateMap.qa.currentAction = 'Verifikasi selesai (0 error).';
      stateMap.mandor.status = 'working';
      stateMap.mandor.currentAction = `Menerima laporan PASS dari Agen D (${tasks.filter((t) => t.done).length}/${tasks.length} tugas selesai).`;
    } else if (latest.type === 'error') {
      if (stateMap[latest.from]) {
        stateMap[latest.from].status = 'revising';
        stateMap[latest.from].currentAction = latest.title;
      }
    }
  }

  const latestAudit = audits[audits.length - 1];
  if (latestAudit && stateMap.auditor.activeModel === AGENT_PROFILES.auditor.defaultModel) {
    stateMap.auditor.activeModel = latestAudit.model;
  }

  return Object.values(stateMap);
}

/**
 * Lists valid AI-monitored project directories inside the workspace root.
 */
export async function listProjects(root = DEFAULT_WORKSPACE_ROOT) {
  let entries = [];
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    entries = [];
  }
  const projects = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (!isValidProjectName(entry.name)) continue;

    const dir = path.join(root, entry.name);
    try {
      const hasTasks = fsSync.existsSync(path.join(dir, 'TASKS.md'));
      const hasAuditLog = fsSync.existsSync(path.join(dir, 'AUDIT_LOG.md'));
      const hasSpec = fsSync.existsSync(path.join(dir, 'SPEC.md'));
      const hasEvents = fsSync.existsSync(path.join(dir, 'office-events.jsonl'));

      if (!hasTasks && !hasAuditLog && !hasSpec && !hasEvents) continue;

      const tasks = hasTasks ? parseTasksMarkdown(await fs.readFile(path.join(dir, 'TASKS.md'), 'utf8')) : [];
      const audits = hasAuditLog ? parseAuditLogMarkdown(await fs.readFile(path.join(dir, 'AUDIT_LOG.md'), 'utf8')) : [];
      const stat = await fs.stat(dir);

      projects.push({
        name: entry.name,
        hasTasks,
        hasAuditLog,
        hasSpec,
        hasEvents,
        taskCount: tasks.length,
        doneCount: tasks.filter((t) => t.done).length,
        auditRounds: audits.length,
        updatedAt: stat.mtime.toISOString(),
      });
    } catch {
      // Skip unreadable sibling directory (e.g., permission-restricted folder)
    }
  }

  if (projects.length === 0 && path.resolve(root) === path.dirname(SELF_PROJECT_DIR)) {
    try {
      const hasTasks = fsSync.existsSync(path.join(SELF_PROJECT_DIR, 'TASKS.md'));
      const hasAuditLog = fsSync.existsSync(path.join(SELF_PROJECT_DIR, 'AUDIT_LOG.md'));
      const hasSpec = fsSync.existsSync(path.join(SELF_PROJECT_DIR, 'SPEC.md'));
      const hasEvents = fsSync.existsSync(path.join(SELF_PROJECT_DIR, 'office-events.jsonl'));
      if (hasTasks || hasAuditLog || hasSpec || hasEvents) {
        const tasks = hasTasks ? parseTasksMarkdown(await fs.readFile(path.join(SELF_PROJECT_DIR, 'TASKS.md'), 'utf8')) : [];
        const audits = hasAuditLog ? parseAuditLogMarkdown(await fs.readFile(path.join(SELF_PROJECT_DIR, 'AUDIT_LOG.md'), 'utf8')) : [];
        const stat = await fs.stat(SELF_PROJECT_DIR);
        projects.push({
          name: SELF_PROJECT_NAME,
          hasTasks,
          hasAuditLog,
          hasSpec,
          hasEvents,
          taskCount: tasks.length,
          doneCount: tasks.filter((t) => t.done).length,
          auditRounds: audits.length,
          updatedAt: stat.mtime.toISOString(),
        });
      }
    } catch {
      // Ignore fallback error
    }
  }

  projects.sort((a, b) => {
    if (a.name === SELF_PROJECT_NAME) return -1;
    if (b.name === SELF_PROJECT_NAME) return 1;
    if (a.name === 'live-ai-office') return -1;
    if (b.name === 'live-ai-office') return 1;
    return a.name.localeCompare(b.name);
  });

  return projects;
}

/**
 * Loads full project state (tasks, spec, audits, events, agents, summary metrics).
 */
export async function loadProjectState(root, projectName) {
  const projectDir = resolveSafeProjectDir(root, projectName);
  const exists = fsSync.existsSync(projectDir);
  if (!exists) {
    throw new Error(`Proyek tidak ditemukan: ${projectName}`);
  }

  const readOptional = async (filename) => {
    try {
      return await fs.readFile(path.join(projectDir, filename), 'utf8');
    } catch (err) {
      if (err && err.code === 'ENOENT') return '';
      throw err;
    }
  };

  const [tasksRaw, auditRaw, specRaw, fileEvents] = await Promise.all([
    readOptional('TASKS.md'),
    readOptional('AUDIT_LOG.md'),
    readOptional('SPEC.md'),
    readEventsJsonl(path.join(projectDir, 'office-events.jsonl')),
  ]);

  const tasks = parseTasksMarkdown(tasksRaw);
  const audits = parseAuditLogMarkdown(auditRaw);
  const isSynthesized = fileEvents.length === 0;
  const events = isSynthesized ? synthesizeEventsFromProject(projectName, tasks, audits, specRaw) : fileEvents;
  const agents = deriveAgentsState(events, tasks, audits);

  const totalFindings = audits.reduce(
    (acc, r) => ({
      critical: acc.critical + r.severity.critical,
      high: acc.high + r.severity.high,
      medium: acc.medium + r.severity.medium,
      low: acc.low + r.severity.low,
    }),
    { critical: 0, high: 0, medium: 0, low: 0 }
  );

  return {
    project: projectName,
    specText: specRaw,
    tasks,
    audits,
    events,
    isSynthesized,
    agents,
    summary: {
      taskCount: tasks.length,
      doneCount: tasks.filter((t) => t.done).length,
      auditRounds: audits.length,
      eventCount: events.length,
      totalFindings,
    },
    fetchedAt: new Date().toISOString(),
  };
}

import { describe, expect, it } from 'vitest';
import path from 'node:path';
import {
  deriveAgentsState,
  isValidProjectName,
  listProjects,
  parseAuditLogMarkdown,
  parseTasksMarkdown,
  resolveSafeProjectDir,
  synthesizeEventsFromProject,
} from '../server/workspace.js';

const SAMPLE_AUDIT_LOG = `# AUDIT_LOG - Demo Validasi

## Putaran 1 — Audit Awal
- **Waktu Audit:** 2026-12-15 10:00
- **Model Auditor:** \`gemini-3.5-flash-lite\`
- **Continuation ID:** \`demo-cont-1\`
- **Status Audit Gemini:** 1 Critical, 2 High, 1 Medium, 0 Low
- **Status Console Playwright:** 1 error

### Feedback Mentah Gemini
\`\`\`markdown
1. [CRITICAL] DOM XSS vulnerability pada initPromoBanner() saat memakai innerHTML.
2. [HIGH] Nilai null pada DOM target belum dicek.
\`\`\`

### Output Playwright
\`\`\`text
TypeError: Cannot set properties of null (setting 'textContent')
\`\`\`

### Tindak Lanjut
- Ganti innerHTML menjadi textContent agar bebas DOM XSS.
- Tambahkan guard null check pada elemen DOM.

---

## Putaran 2 — Verifikasi Ulang
- **Waktu Audit:** 2026-12-15 10:12
- **Model Auditor:** \`gemini-3.5-flash\`
- **Continuation ID:** \`demo-cont-2\`
- **Status Audit Gemini:** 0 Critical, 0 High, 0 Medium, 0 Low
- **Status Console Playwright:** 0 error

### Feedback Mentah Gemini
\`\`\`markdown
Excellent mitigation of DOM XSS and null safety checks verified cleanly.
\`\`\`

### Output Playwright
\`\`\`text
Total messages: 0 (Errors: 0, Warnings: 0)
\`\`\`
`;

describe('Workspace Security & Parsers', () => {
  it('blocks path traversal and hidden system folder names', () => {
    expect(isValidProjectName('demo-live')).toBe(true);
    expect(isValidProjectName('live-ai-office')).toBe(true);
    expect(isValidProjectName('../secret')).toBe(false);
    expect(isValidProjectName('..\\secret')).toBe(false);
    expect(isValidProjectName('.git')).toBe(false);
    expect(isValidProjectName('.env')).toBe(false);
    expect(isValidProjectName('node_modules')).toBe(false);
    expect(isValidProjectName('')).toBe(false);

    const testRoot = path.resolve(import.meta.dirname, '..');
    expect(() => resolveSafeProjectDir(testRoot, '../etc')).toThrow();
    const safe = resolveSafeProjectDir(testRoot, 'demo-live');
    expect(safe.endsWith(path.join(path.basename(testRoot), 'demo-live'))).toBe(true);
  });

  it('parses TASKS.md checkbox items accurately', () => {
    const md = `# TASKS
- [x] **Tugas 1:** Setup awal
- [ ] **Tugas 2:** Audit kode
`;
    const tasks = parseTasksMarkdown(md);
    expect(tasks).toHaveLength(2);
    expect(tasks[0].done).toBe(true);
    expect(tasks[0].title).toBe('Tugas 1: Setup awal');
    expect(tasks[1].done).toBe(false);
    expect(tasks[1].title).toBe('Tugas 2: Audit kode');
  });

  it('parses AUDIT_LOG.md into 2 rounds preserving raw feedback without external workspace deps', () => {
    const rounds = parseAuditLogMarkdown(SAMPLE_AUDIT_LOG);

    expect(rounds).toHaveLength(2);

    // Putaran 1
    expect(rounds[0].roundNumber).toBe(1);
    expect(rounds[0].model).toBe('gemini-3.5-flash-lite');
    expect(rounds[0].severity.critical).toBe(1);
    expect(rounds[0].severity.high).toBe(2);
    expect(rounds[0].playwrightErrors).toBe(1);
    expect(rounds[0].rawGeminiFeedback).toContain('DOM XSS vulnerability');
    expect(rounds[0].rawGeminiFeedback).toContain('initPromoBanner()');
    expect(rounds[0].rawPlaywrightOutput).toContain('TypeError: Cannot set properties of null');
    expect(rounds[0].followUps.length).toBeGreaterThanOrEqual(1);

    // Putaran 2
    expect(rounds[1].roundNumber).toBe(2);
    expect(rounds[1].severity.critical).toBe(0);
    expect(rounds[1].severity.high).toBe(0);
    expect(rounds[1].playwrightErrors).toBe(0);
    expect(rounds[1].rawGeminiFeedback).toContain('Excellent mitigation of DOM XSS');
  });

  it('synthesizes ordered transparent handoff events and derives agent states', () => {
    const rounds = parseAuditLogMarkdown(SAMPLE_AUDIT_LOG);
    const tasks = [{ id: 'task-1', title: 'Kalkulator Estimasi Biaya', done: true, raw: '- [x] Kalkulator' }];

    const events = synthesizeEventsFromProject('sample-project', tasks, rounds, 'SPEC');
    expect(events[0].from).toBe('mandor');
    expect(events[0].to).toBe('developer');
    expect(events.some((e) => e.from === 'auditor' && e.to === 'developer' && e.type === 'revision_request')).toBe(
      true
    );
    expect(events.some((e) => e.from === 'auditor' && e.to === 'qa' && e.type === 'audit_pass')).toBe(true);
    expect(events[events.length - 1].from).toBe('qa');
    expect(events[events.length - 1].to).toBe('mandor');

    const agents = deriveAgentsState(events, tasks, rounds);
    expect(agents).toHaveLength(4);
    const mandor = agents.find((a) => a.id === 'mandor');
    expect(mandor?.receivedCount).toBeGreaterThanOrEqual(1);
  });

  it('lists live-ai-office safely and ignores missing directories cleanly', async () => {
    const missing = await listProjects(path.resolve(import.meta.dirname, 'nonexistent-workspace-dir'));
    expect(missing).toEqual([]);

    const workspaceParent = path.resolve(import.meta.dirname, '..', '..');
    const projects = await listProjects(workspaceParent);
    expect(projects.some((p) => p.name === 'live-ai-office')).toBe(true);
  });
});

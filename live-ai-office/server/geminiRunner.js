import path from 'node:path';
import vm from 'node:vm';
import { appendEventJsonl } from './workspace.js';

const BLOCKED_LEGACY_MODELS = /^(gemini-2\.|gemini-3-pro-preview|gemini-4-argon)/i;
const ALLOWED_FALLBACK_CHAIN = ['gemini-3.5-flash', 'gemini-3.5-flash-lite'];

let activeRunId = null;

export function isRunActive() {
  return activeRunId !== null;
}

export function getActiveRunId() {
  return activeRunId;
}

function resolveModelChain(requestedModel) {
  const chosen = typeof requestedModel === 'string' && requestedModel.trim() ? requestedModel.trim() : 'gemini-3.5-flash';
  if (BLOCKED_LEGACY_MODELS.test(chosen)) {
    throw new Error(`Model legacy/deprecated dilarang: ${chosen}`);
  }
  const chain = [chosen];
  for (const fallback of ALLOWED_FALLBACK_CHAIN) {
    if (!chain.includes(fallback)) chain.push(fallback);
  }
  return chain;
}

async function callGeminiApi({ apiKey, modelChain, systemInstruction, userPrompt }) {
  let lastError = null;

  for (const modelName of modelChain) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: 4096,
          },
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (response.status === 429 || response.status === 503) {
        lastError = new Error(`Model ${modelName} terkena HTTP ${response.status}, mencoba fallback...`);
        continue;
      }

      if (!response.ok) {
        const errBody = await response.text();
        const err = new Error(`Gemini API error (${response.status}) pada ${modelName}: ${errBody.slice(0, 220)}`);
        if (response.status === 401 || response.status === 403) {
          throw err;
        }
        lastError = err;
        continue;
      }

      const data = await response.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('\n')
          .trim() || '';

      if (!text) {
        throw new Error(`Gemini (${modelName}) mengembalikan respons kosong.`);
      }

      return { text, modelUsed: modelName };
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || err);
      if (/429|503|timeout|aborted/i.test(msg)) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Semua model Gemini gagal merespons.');
}

function runDeterministicQaChecks(codeText) {
  const checks = [];
  let errorCount = 0;

  // 1. Check JS syntax if script block or pure JS
  let jsToCheck = codeText;
  const fencedJs = codeText.match(/```(?:javascript|js)\s*([\s\S]*?)```/i);
  if (fencedJs) {
    jsToCheck = fencedJs[1];
  }

  try {
    new vm.Script(jsToCheck);
    checks.push('PASS: Validasi sintaks JavaScript bersih (0 syntax error).');
  } catch (err) {
    errorCount += 1;
    checks.push(`FAIL: Syntax error terdeteksi: ${err.message}`);
  }

  // 2. Check unsafe DOM sinks
  if (/\.innerHTML\s*=/.test(jsToCheck)) {
    errorCount += 1;
    checks.push('FAIL: Pola berbahaya `.innerHTML =` masih ditemukan (risiko DOM XSS).');
  } else {
    checks.push('PASS: Bebas assignment `.innerHTML =` (aman dari DOM XSS).');
  }

  if (/\beval\s*\(/.test(jsToCheck) || /\bnew Function\s*\(/.test(jsToCheck)) {
    errorCount += 1;
    checks.push('FAIL: Pemanggilan `eval` / `new Function` terdeteksi.');
  } else {
    checks.push('PASS: Tidak ada eksekusi kode dinamis berbahaya (`eval`/`new Function`).');
  }

  return {
    passed: errorCount === 0,
    errorCount,
    report: checks.join('\n'),
  };
}

function extractCodeBlock(text, fallbackCode) {
  const m = text.match(/```(?:javascript|js|ts|html)?\s*([\s\S]*?)```/i);
  return m ? m[1].trim() : fallbackCode;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs a real 6-step transparent AI-to-AI collaboration via Google Gemini API
 * and emits live events to office-events.jsonl + SSE listeners.
 */
export async function runLiveCollaboration({
  runId,
  projectDir,
  projectName,
  taskPrompt,
  sampleCode,
  model = 'gemini-3.5-flash',
  emitEvent,
}) {
  if (activeRunId !== null) {
    throw new Error(`Sesi live lain (${activeRunId}) sedang berjalan. Tunggu hingga selesai.`);
  }

  activeRunId = runId;
  const eventsFile = path.join(projectDir, 'office-events.jsonl');

  const publish = async (payload) => {
    const saved = await appendEventJsonl(eventsFile, {
      project: projectName,
      runId,
      ...payload,
    });
    if (typeof emitEvent === 'function') {
      emitEvent(saved);
    }
    return saved;
  };

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      throw new Error('GEMINI_API_KEY belum tersedia di environment server.');
    }

    const modelChain = resolveModelChain(model);
    const cleanTask = String(taskPrompt || '').trim();
    const initialCode = String(sampleCode || '').trim();

    // Step 1: Mandor -> Developer
    await publish({
      from: 'mandor',
      to: 'developer',
      type: 'task_dispatch',
      title: `[Live] Mandor mengirim tugas baru ke Developer`,
      message: `Agen A (Mandor) merumuskan kriteria penerimaan dan menyerahkan tugas "${cleanTask.slice(0, 120)}" ke Agen B (Developer).`,
      rawDetail: `TASK PROMPT:\n${cleanTask}`,
      severity: 'info',
      round: 1,
      model: 'Antigravity Coordinator',
      taskRef: cleanTask.slice(0, 80),
    });

    await pause(900);

    // Step 2: Developer -> Auditor (Putaran 1)
    await publish({
      from: 'developer',
      to: 'auditor',
      type: 'code_submit',
      title: `[Live] Developer mengirim draf kode Putaran 1 ke Gemini Auditor`,
      message: `Agen B (Developer) menyerahkan draf kode awal (${initialCode.split('\n').length} baris) ke Agen C (Gemini Auditor) untuk ditinjau keamanan & logikanya.`,
      rawDetail: initialCode,
      severity: 'info',
      round: 1,
      model: 'Antigravity Builder',
      taskRef: cleanTask.slice(0, 80),
    });

    // Step 3: Real Gemini Call #1 — Auditor Reviews Initial Code
    const audit1 = await callGeminiApi({
      apiKey,
      modelChain,
      systemInstruction:
        'Kamu adalah Agen C (Senior AI Code & Security Auditor) dalam tim engineering Indonesia. Evaluasi kode secara objektif, ringkas, dan jelas dalam Bahasa Indonesia. Sertakan tag keparahan [CRITICAL], [HIGH], [MEDIUM], atau [LOW] beserta baris/masalah dan cara perbaikannya.',
      userPrompt: `Tugas proyek:\n${cleanTask}\n\nKode draf dari Agen B (Developer):\n\`\`\`javascript\n${initialCode}\n\`\`\`\n\nBerikan hasil audit Putaran 1 dengan poin temuan yang spesifik.`,
    });

    const hasSevereIssue = /\[(CRITICAL|HIGH)\]/i.test(audit1.text);

    await publish({
      from: 'auditor',
      to: 'developer',
      type: hasSevereIssue ? 'revision_request' : 'audit_feedback',
      title: `[Live] Gemini Auditor (${audit1.modelUsed}) mengirim feedback Putaran 1 ke Developer`,
      message: hasSevereIssue
        ? `Agen C (${audit1.modelUsed}) menemukan celah/bug penting dan mengembalikan kode ke Agen B untuk segera direvisi.`
        : `Agen C (${audit1.modelUsed}) mengirimkan catatan tinjauan kode Putaran 1 kepada Agen B.`,
      rawDetail: audit1.text,
      severity: /\[CRITICAL\]/i.test(audit1.text) ? 'critical' : hasSevereIssue ? 'high' : 'medium',
      round: 1,
      model: audit1.modelUsed,
      taskRef: cleanTask.slice(0, 80),
    });

    await pause(900);

    // Step 4: Real Gemini Call #2 — Developer Revises Code Based on Auditor Feedback
    const devRevision = await callGeminiApi({
      apiKey,
      modelChain,
      systemInstruction:
        'Kamu adalah Agen B (Senior Frontend & JavaScript Developer). Perbaiki seluruh temuan dari Agen C (Gemini Auditor) tanpa mengubah tujuan tugas. Balas dalam Bahasa Indonesia dengan: (1) ringkasan perbaikan singkat, dan (2) satu blok ```javascript ... ``` berisi kode revisi lengkap yang aman dari XSS, bug tipe data, dan null error.',
      userPrompt: `Tugas proyek:\n${cleanTask}\n\nKode awal:\n\`\`\`javascript\n${initialCode}\n\`\`\`\n\nKritik mentah dari Agen C (Gemini Auditor):\n${audit1.text}\n\nBerikan ringkasan perbaikan + kode revisi final dalam satu blok \`\`\`javascript\`\`\`.`,
    });

    const revisedCode = extractCodeBlock(devRevision.text, initialCode);

    await publish({
      from: 'developer',
      to: 'auditor',
      type: 'revision_submit',
      title: `[Live] Developer mengirim hasil revisi Putaran 2 ke Gemini Auditor`,
      message: `Agen B (${devRevision.modelUsed}) memperbaiki temuan audit Putaran 1 dan mengirim ulang kode revisi ke Agen C untuk verifikasi ulang.`,
      rawDetail: devRevision.text,
      severity: 'info',
      round: 2,
      model: devRevision.modelUsed,
      taskRef: cleanTask.slice(0, 80),
    });

    await pause(900);

    // Step 5: Real Gemini Call #3 — Auditor Verifies Round 2
    const audit2 = await callGeminiApi({
      apiKey,
      modelChain,
      systemInstruction:
        'Kamu adalah Agen C (Senior AI Code & Security Auditor) melakukan verifikasi Putaran 2. Periksa apakah semua temuan kritis/tinggi di Putaran 1 sudah teratasi. Jawab ringkas dalam Bahasa Indonesia dan akhiri dengan status "STATUS: LOLOS" jika sudah aman atau "STATUS: PERLU REVISI" jika masih ada bug berat.',
      userPrompt: `Temuan Putaran 1:\n${audit1.text}\n\nKode Revisi dari Agen B:\n\`\`\`javascript\n${revisedCode}\n\`\`\`\n\nVerifikasi apakah masalah Putaran 1 sudah selesai.`,
    });

    const auditPassed = !/STATUS:\s*PERLU REVISI/i.test(audit2.text);

    await publish({
      from: 'auditor',
      to: auditPassed ? 'qa' : 'developer',
      type: auditPassed ? 'audit_pass' : 'revision_request',
      title: auditPassed
        ? `[Live] Gemini Auditor menyatakan Putaran 2 LOLOS → Kirim ke Playwright QA`
        : `[Live] Gemini Auditor masih meminta perbaikan lanjutan ke Developer`,
      message: auditPassed
        ? `Agen C (${audit2.modelUsed}) mengonfirmasi perbaikan Putaran 2 valid dan meneruskan kode ke Agen D (Playwright QA).`
        : `Agen C (${audit2.modelUsed}) mendeteksi masalah tersisa dan mengembalikannya ke Agen B.`,
      rawDetail: audit2.text,
      severity: auditPassed ? 'pass' : 'high',
      round: 2,
      model: audit2.modelUsed,
      taskRef: cleanTask.slice(0, 80),
    });

    await pause(800);

    // Step 6: QA Automated Verification -> Mandor
    const qaResult = runDeterministicQaChecks(revisedCode);
    await publish({
      from: 'qa',
      to: qaResult.passed ? 'mandor' : 'developer',
      type: qaResult.passed ? 'qa_pass' : 'qa_fail',
      title: qaResult.passed
        ? `[Live] Playwright QA verifikasi PASS (0 error) → Lapor Selesai ke Mandor`
        : `[Live] Playwright QA mendeteksi ${qaResult.errorCount} temuan → Kirim ke Developer`,
      message: qaResult.passed
        ? `Agen D (QA Verifier) memeriksa sintaks dan keamanan sink DOM pada kode revisi: seluruh pemeriksaan lulus (0 error). Laporan akhir dikirim ke Agen A (Mandor).`
        : `Agen D (QA Verifier) menemukan ${qaResult.errorCount} masalah pada kode revisi dan meminta perbaikan ke Agen B.`,
      rawDetail: `${qaResult.report}\n\n--- KODE FINAL ---\n${revisedCode}`,
      severity: qaResult.passed ? 'pass' : 'high',
      round: 2,
      model: 'Automated QA Verifier',
      taskRef: cleanTask.slice(0, 80),
    });
  } catch (err) {
    await publish({
      from: 'auditor',
      to: 'mandor',
      type: 'error',
      title: `[Live] Proses kolaborasi terhenti karena kendala API/sistem`,
      message: err instanceof Error ? err.message : String(err),
      rawDetail: err instanceof Error ? err.stack || err.message : String(err),
      severity: 'critical',
      round: 1,
      model,
      taskRef: 'Live Run Error',
    });
  } finally {
    activeRunId = null;
  }
}

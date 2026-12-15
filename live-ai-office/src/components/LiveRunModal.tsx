import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

interface LiveRunModalProps {
  open: boolean;
  geminiConfigured: boolean;
  selectedProject: string;
  onClose: () => void;
  onStartRun: (payload: {
    project: string;
    taskPrompt: string;
    sampleCode: string;
    model: string;
  }) => Promise<void>;
}

const DEFAULT_TASK_PROMPT =
  'Buat fungsi renderInvoiceCard(container, clientName, priceInput) yang menghitung total harga + PPN 11%, memformat Rupiah dengan Intl.NumberFormat, dan menampilkan nama klien secara aman bebas DOM XSS.';

const DEFAULT_SAMPLE_CODE = `function renderInvoiceCard(container, clientName, priceInput) {
  const tax = priceInput * 0.11;
  const total = priceInput + tax;
  container.innerHTML = '<div class="card"><h4>' + clientName + '</h4><p>Total: Rp ' + total + '</p></div>';
}`;

export const LiveRunModal: React.FC<LiveRunModalProps> = ({
  open,
  geminiConfigured,
  selectedProject,
  onClose,
  onStartRun,
}) => {
  const [taskPrompt, setTaskPrompt] = useState(DEFAULT_TASK_PROMPT);
  const [sampleCode, setSampleCode] = useState(DEFAULT_SAMPLE_CODE);
  const [model, setModel] = useState('gemini-3.5-flash');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onStartRun({
        project: selectedProject,
        taskPrompt,
        sampleCode,
        model,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai sesi live.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Sparkles size={20} className="sparkle-icon" />
            <div>
              <h3>Uji Live AI-to-AI (Real Google Gemini)</h3>
              <p className="modal-sub">
                Mandor ➔ Developer ➔ Gemini Auditor (Putaran 1) ➔ Revisi Developer ➔ Verifikasi Putaran 2 ➔ QA
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className={`api-status-banner ${geminiConfigured ? 'ok' : 'warn'}`}>
          {geminiConfigured
            ? 'GEMINI_API_KEY terdeteksi aktif di server. Setiap langkah di kantor 3D akan memanggil Gemini API secara nyata.'
            : 'Peringatan: GEMINI_API_KEY belum terdeteksi di environment server. Uji live akan menampilkan pesan kendala API secara transparan.'}
        </div>

        <form onSubmit={handleSubmit} className="live-run-form">
          <label>
            <span>Model Gemini Auditor &amp; Developer</span>
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              <option value="gemini-3.5-flash">gemini-3.5-flash (Default &amp; Cepat)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Ringan &amp; Hemat Kuota)</option>
              <option value="gemini-3.8-flash">gemini-3.8-flash (Penalaran Seimbang)</option>
            </select>
          </label>

          <label>
            <span>Instruksi Tugas dari Agen A (Mandor)</span>
            <textarea
              rows={3}
              value={taskPrompt}
              onChange={(e) => setTaskPrompt(e.target.value)}
              required
            />
          </label>

          <label>
            <span>Draf Kode Awal dari Agen B (Developer) — sengaja berisi celah agar diaudit</span>
            <textarea
              rows={6}
              className="code-textarea"
              value={sampleCode}
              onChange={(e) => setSampleCode(e.target.value)}
              required
            />
          </label>

          {errorMsg && <div className="form-error">{errorMsg}</div>}

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Sparkles size={15} />
              <span>{submitting ? 'Memulai...' : 'Mulai Kolaborasi Live'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

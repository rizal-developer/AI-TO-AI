import React from 'react';
import { ArrowRight, BellRing, X } from 'lucide-react';
import type { AgentId, OfficeEvent } from '../types';

export interface ToastNotice {
  id: string;
  kind: 'event' | 'cat';
  badge: string;
  accent: 'cyan' | 'blue' | 'amber' | 'red' | 'green';
  routeLabel?: string;
  title: string;
  message: string;
  event?: OfficeEvent;
}

interface FeedbackToastProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
  onInspectEvent: (ev: OfficeEvent) => void;
}

const AGENT_SHORT: Record<AgentId, string> = {
  mandor: 'Mandor',
  developer: 'Developer',
  auditor: 'Gemini Auditor',
  qa: 'Playwright QA',
};

export function createToastFromEvent(ev: OfficeEvent): ToastNotice {
  const accent: ToastNotice['accent'] =
    ev.type === 'revision_request' || ev.type === 'qa_fail' || ev.type === 'error'
      ? 'red'
      : ev.type === 'audit_pass' || ev.type === 'qa_pass'
        ? 'green'
        : ev.type === 'task_dispatch'
          ? 'cyan'
          : ev.type === 'audit_feedback'
            ? 'amber'
            : 'blue';

  const badgeMap: Record<string, string> = {
    task_dispatch: 'TUGAS BARU',
    code_submit: 'KIRIM KODE',
    revision_submit: 'KIRIM REVISI',
    audit_feedback: 'MASUKAN AUDIT',
    revision_request: 'KRITIK & REVISI',
    audit_pass: 'AUDIT LOLOS',
    qa_pass: 'QA PASS',
    qa_fail: 'TEMUAN QA',
    error: 'KENDALA',
  };

  return {
    id: `toast-${ev.id}-${Date.now()}`,
    kind: 'event',
    badge: badgeMap[ev.type] || 'AKTIVITAS',
    accent,
    routeLabel: `${AGENT_SHORT[ev.from] || ev.from} ➔ ${AGENT_SHORT[ev.to] || ev.to}`,
    title: ev.title,
    message: ev.message,
    event: ev,
  };
}

export const FeedbackToast: React.FC<FeedbackToastProps> = ({
  toast,
  onDismiss,
  onInspectEvent,
}) => {
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      className={`feedback-toast accent-${toast.accent}`}
      role="status"
      aria-live="polite"
      data-testid="live-feedback-toast"
    >
      <div className="toast-top">
        <span className={`event-badge badge-${toast.accent}`}>
          <BellRing size={11} />
          {toast.badge}
        </span>
        {toast.routeLabel && (() => {
          const parts = toast.routeLabel.split(' ➔ ');
          return (
            <span className="toast-route">
              {parts[0]}
              {parts[1] ? (
                <>
                  {' '}
                  <ArrowRight size={12} /> {parts[1]}
                </>
              ) : null}
            </span>
          );
        })()}
        <button
          type="button"
          className="toast-close"
          onClick={onDismiss}
          aria-label="Tutup Notifikasi"
        >
          <X size={13} />
        </button>
      </div>

      <div className="toast-title">{toast.title}</div>
      <div className="toast-msg">{toast.message}</div>

      {toast.event && (
        <div className="toast-actions">
          <button
            type="button"
            className="toast-inspect-btn"
            onClick={() => onInspectEvent(toast.event!)}
          >
            Lihat Detail &amp; Feedback Mentah
          </button>
        </div>
      )}

      <div className="toast-progress" />
    </div>
  );
};

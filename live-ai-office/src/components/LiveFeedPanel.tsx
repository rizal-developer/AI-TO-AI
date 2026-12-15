import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import type { AgentId, OfficeEvent } from '../types';

interface LiveFeedPanelProps {
  events: OfficeEvent[];
  selectedEventId: string | null;
  latestArrivalId: string | null;
  forceExpandEventId: string | null;
  onSelectEvent: (ev: OfficeEvent) => void;
}

const AGENT_SHORT_NAME: Record<AgentId, string> = {
  mandor: 'Agen A · Mandor',
  developer: 'Agen B · Developer',
  auditor: 'Agen C · Gemini Auditor',
  qa: 'Agen D · Playwright QA',
};

const TYPE_META: Record<string, { label: string; badgeClass: string }> = {
  task_dispatch: { label: 'KIRIM TUGAS', badgeClass: 'badge-cyan' },
  code_submit: { label: 'SUBMIT KODE', badgeClass: 'badge-blue' },
  revision_submit: { label: 'KIRIM REVISI', badgeClass: 'badge-blue' },
  audit_feedback: { label: 'FEEDBACK AUDIT', badgeClass: 'badge-amber' },
  revision_request: { label: 'KRITIK / REVISI', badgeClass: 'badge-red' },
  audit_pass: { label: 'AUDIT LOLOS', badgeClass: 'badge-green' },
  qa_pass: { label: 'QA PASS', badgeClass: 'badge-green' },
  qa_fail: { label: 'QA ERROR', badgeClass: 'badge-red' },
  error: { label: 'ERROR', badgeClass: 'badge-red' },
};

type FilterKind = 'all' | 'task' | 'code' | 'critique' | 'pass';

export const LiveFeedPanel: React.FC<LiveFeedPanelProps> = ({
  events,
  selectedEventId,
  latestArrivalId,
  forceExpandEventId,
  onSelectEvent,
}) => {
  const [filter, setFilter] = useState<FilterKind>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!forceExpandEventId) return;
    setFilter('all');
    setExpandedIds((prev) => ({ ...prev, [forceExpandEventId]: true }));
  }, [forceExpandEventId]);

  const filteredEvents = useMemo(() => {
    const list = [...events].reverse();
    if (filter === 'all') return list;
    return list.filter((ev) => {
      if (filter === 'task') return ev.type === 'task_dispatch';
      if (filter === 'code') return ev.type === 'code_submit' || ev.type === 'revision_submit';
      if (filter === 'critique') {
        return ev.type === 'revision_request' || ev.type === 'audit_feedback' || ev.type === 'qa_fail' || ev.type === 'error';
      }
      return ev.type === 'audit_pass' || ev.type === 'qa_pass';
    });
  }, [events, filter]);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="panel-body">
      <div className="filter-bar">
        {(
          [
            ['all', 'Semua'],
            ['task', 'Tugas'],
            ['code', 'Kode'],
            ['critique', 'Kritik/Revisi'],
            ['pass', 'Lolos/QA'],
          ] as [FilterKind, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`filter-pill ${filter === key ? 'active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="empty-state">
          Belum ada catatan kolaborasi untuk filter ini. Klik <strong>Uji Live AI-to-AI</strong> atau{' '}
          <strong>Replay Audit</strong> untuk melihat agen bekerja saling memberi feedback.
        </div>
      ) : (
        <div className="feed-list">
          {filteredEvents.map((ev) => {
            const meta = TYPE_META[ev.type] || { label: ev.type.toUpperCase(), badgeClass: 'badge-blue' };
            const isExpanded = Boolean(expandedIds[ev.id]);
            const isSelected = ev.id === selectedEventId;
            const isNewest = ev.id === latestArrivalId;
            const timeLabel = ev.ts ? new Date(ev.ts).toLocaleTimeString('id-ID') : '';

            return (
              <article
                key={ev.id}
                className={`feed-card ${isSelected ? 'selected' : ''} ${isNewest ? 'fresh-arrival' : ''}`}
                onClick={() => onSelectEvent(ev)}
              >
                <div className="feed-card-top">
                  <span className={`event-badge ${meta.badgeClass}`}>{meta.label}</span>
                  {isNewest ? <span className="baru-pill">BARU</span> : null}
                  {ev.round ? <span className="round-pill">Putaran {ev.round}</span> : null}
                  <span className="feed-time">{timeLabel}</span>
                </div>

                <div className="handoff-route">
                  <span className={`agent-tag agent-${ev.from}`}>{AGENT_SHORT_NAME[ev.from] || ev.from}</span>
                  <ArrowRight size={14} className="route-arrow" />
                  <span className={`agent-tag agent-${ev.to}`}>{AGENT_SHORT_NAME[ev.to] || ev.to}</span>
                </div>

                <h4 className="feed-title">{ev.title}</h4>
                <p className="feed-message">{ev.message}</p>

                <div className="feed-meta-row">
                  {ev.model ? (
                    <span className="model-chip">
                      <Sparkles size={11} />
                      {ev.model}
                    </span>
                  ) : null}

                  {ev.rawDetail ? (
                    <button
                      type="button"
                      className="raw-toggle-btn"
                      onClick={(e) => toggleExpand(ev.id, e)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <span>{isExpanded ? 'Tutup Teks Mentah' : 'Lihat Feedback / Teks Mentah'}</span>
                    </button>
                  ) : null}
                </div>

                {isExpanded && ev.rawDetail ? (
                  <pre className="raw-detail-pre">{ev.rawDetail}</pre>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

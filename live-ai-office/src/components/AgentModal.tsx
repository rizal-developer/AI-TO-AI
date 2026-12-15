import React from 'react';
import { X } from 'lucide-react';
import type { AgentState, OfficeEvent } from '../types';

interface AgentModalProps {
  agent: AgentState | null;
  events: OfficeEvent[];
  onClose: () => void;
}

export const AgentModal: React.FC<AgentModalProps> = ({ agent, events, onClose }) => {
  if (!agent) return null;

  const related = events.filter((ev) => ev.from === agent.id || ev.to === agent.id).slice(-12).reverse();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="color-dot" style={{ backgroundColor: agent.color }} />
            <div>
              <h3>{agent.name}</h3>
              <p className="modal-sub">
                {agent.role} · Skill: <code>{agent.skill}</code>
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="agent-stats-grid">
          <div className="mini-card">
            <span>Status</span>
            <strong className="uppercase">{agent.status}</strong>
          </div>
          <div className="mini-card">
            <span>Model Aktif</span>
            <strong>{agent.activeModel}</strong>
          </div>
          <div className="mini-card">
            <span>Kirim / Terima</span>
            <strong>
              {agent.sentCount} keluar · {agent.receivedCount} masuk
            </strong>
          </div>
        </div>

        <div className="current-action-box">
          <strong>Aktivitas Terkini:</strong>
          <p>{agent.currentAction}</p>
        </div>

        <h4 className="section-label">Riwayat Komunikasi Agen Ini</h4>
        {related.length === 0 ? (
          <div className="empty-state">Belum ada pesan keluar/masuk untuk agen ini.</div>
        ) : (
          <div className="modal-events-list">
            {related.map((ev) => (
              <div key={ev.id} className="modal-event-item">
                <div className="modal-event-head">
                  <span>{ev.from === agent.id ? `➔ Ke ${ev.to}` : `⬅ Dari ${ev.from}`}</span>
                  <span>{ev.ts ? new Date(ev.ts).toLocaleTimeString('id-ID') : ''}</span>
                </div>
                <strong>{ev.title}</strong>
                <p>{ev.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

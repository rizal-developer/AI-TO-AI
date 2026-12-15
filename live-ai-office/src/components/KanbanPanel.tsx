import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import type { AgentState, TaskItem } from '../types';

interface KanbanPanelProps {
  tasks: TaskItem[];
  agents: AgentState[];
  specText: string;
}

export const KanbanPanel: React.FC<KanbanPanelProps> = ({ tasks, agents, specText }) => {
  const activeCount = agents.filter((a) => a.status !== 'idle').length;

  return (
    <div className="panel-body">
      <div className="kanban-summary-grid">
        <div className="mini-card">
          <span>Tugas Selesai</span>
          <strong>
            {tasks.filter((t) => t.done).length} / {tasks.length}
          </strong>
        </div>
        <div className="mini-card">
          <span>Kru Sedang Bekerja</span>
          <strong>{activeCount} / 4 Agen</strong>
        </div>
      </div>

      <h4 className="section-label">
        Daftar Tugas (<code>TASKS.md</code>)
      </h4>
      {tasks.length === 0 ? (
        <div className="empty-state">Tidak ada daftar tugas pada proyek ini.</div>
      ) : (
        <ul className="task-checklist">
          {tasks.map((t) => (
            <li key={t.id} className={`task-row ${t.done ? 'done' : ''}`}>
              {t.done ? (
                <CheckCircle2 size={16} className="task-icon done" />
              ) : (
                <Circle size={16} className="task-icon" />
              )}
              <span>{t.title}</span>
            </li>
          ))}
        </ul>
      )}

      {specText && (
        <>
          <h4 className="section-label">
            Spesifikasi (<code>SPEC.md</code>)
          </h4>
          <pre className="raw-detail-pre spec-preview">{specText}</pre>
        </>
      )}
    </div>
  );
};

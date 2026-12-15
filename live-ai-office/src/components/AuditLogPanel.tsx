import React from 'react';
import type { AuditRound } from '../types';

interface AuditLogPanelProps {
  audits: AuditRound[];
}

export const AuditLogPanel: React.FC<AuditLogPanelProps> = ({ audits }) => {
  if (audits.length === 0) {
    return (
      <div className="panel-body">
        <div className="empty-state">
          Proyek ini belum memiliki file <code>AUDIT_LOG.md</code>.
        </div>
      </div>
    );
  }

  return (
    <div className="panel-body">
      <div className="audit-list">
        {audits.map((round) => (
          <section key={round.id} className="audit-card">
            <div className="audit-header">
              <h4>{round.heading}</h4>
              <span className="model-chip">{round.model}</span>
            </div>

            <div className="severity-row">
              <span className={`sev-pill ${round.severity.critical > 0 ? 'crit' : 'ok'}`}>
                Critical: {round.severity.critical}
              </span>
              <span className={`sev-pill ${round.severity.high > 0 ? 'high' : 'ok'}`}>
                High: {round.severity.high}
              </span>
              <span className="sev-pill med">Medium: {round.severity.medium}</span>
              <span className="sev-pill low">Low: {round.severity.low}</span>
              <span className={`sev-pill ${round.playwrightErrors > 0 ? 'high' : 'ok'}`}>
                Playwright Err: {round.playwrightErrors}
              </span>
            </div>

            {round.timestamp && (
              <div className="audit-meta-line">
                Waktu: <strong>{round.timestamp}</strong>
                {round.continuationId ? ` · ID: ${round.continuationId.slice(0, 12)}…` : ''}
              </div>
            )}

            {round.rawGeminiFeedback && (
              <details className="audit-details" open={round.roundNumber === audits.length}>
                <summary>Feedback Mentah Gemini (expert_analysis)</summary>
                <pre className="raw-detail-pre">{round.rawGeminiFeedback}</pre>
              </details>
            )}

            {round.rawPlaywrightOutput && (
              <details className="audit-details">
                <summary>Output Mentah Playwright</summary>
                <pre className="raw-detail-pre">{round.rawPlaywrightOutput}</pre>
              </details>
            )}

            {round.followUps.length > 0 && (
              <div className="followups-box">
                <strong>Tindak Lanjut Perbaikan:</strong>
                <ul>
                  {round.followUps.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};

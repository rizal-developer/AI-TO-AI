import React from 'react';
import type { AgentId, AgentState, OfficeEvent, ThemeMode } from '../types';

interface Floorplan2DProps {
  agents: AgentState[];
  activeEvent: OfficeEvent | null;
  theme: ThemeMode;
  onSelectAgent: (id: AgentId) => void;
}

const STATION_COORDS: Record<AgentId, { x: number; y: number; label: string }> = {
  mandor: { x: 185, y: 155, label: 'Meja Agen A · Mandor' },
  developer: { x: 385, y: 155, label: 'Meja Agen B · Developer' },
  auditor: { x: 185, y: 365, label: 'Meja Agen C · Gemini Auditor' },
  qa: { x: 385, y: 365, label: 'Meja Agen D · Playwright QA' },
};

function getEventStroke(ev: OfficeEvent): string {
  if (ev.type === 'revision_request' || ev.type === 'qa_fail' || ev.type === 'error') return '#ef4444';
  if (ev.type === 'audit_pass' || ev.type === 'qa_pass') return '#10b981';
  if (ev.type === 'task_dispatch') return '#06b6d4';
  if (ev.type === 'audit_feedback') return '#f59e0b';
  return '#3b82f6';
}

export const Floorplan2D: React.FC<Floorplan2DProps> = ({
  agents,
  activeEvent,
  theme,
  onSelectAgent,
}) => {
  const isEvening = theme === 'evening';
  const bg = isEvening ? '#0f172a' : '#e2e8f0';
  const floor = isEvening ? '#1e293b' : '#f8fafc';
  const border = isEvening ? '#334155' : '#94a3b8';
  const textCol = isEvening ? '#e2e8f0' : '#0f172a';

  return (
    <div className="floorplan-2d-wrap" data-testid="floorplan-2d">
      <svg viewBox="0 0 860 500" className="floorplan-svg" role="img" aria-label="Denah Kantor AI 2D">
        <defs>
          <marker id="arrow-active" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
            <path d="M0,0 L0,6 L9,3 z" fill={activeEvent ? getEventStroke(activeEvent) : '#38bdf8'} />
          </marker>
        </defs>

        {/* Background & Courtyard */}
        <rect x="0" y="0" width="860" height="500" rx="18" fill={bg} />
        <rect x="28" y="28" width="660" height="444" rx="14" fill={floor} stroke={border} strokeWidth="3" />

        {/* Courtyard & Merah Putih */}
        <rect x="708" y="28" width="124" height="444" rx="14" fill={isEvening ? '#172554' : '#cbd5e1'} />
        <rect x="720" y="42" width="100" height="120" rx="10" fill="#16a34a" opacity="0.75" />
        <rect x="752" y="64" width="38" height="14" fill="#dc2626" />
        <rect x="752" y="78" width="38" height="14" fill="#ffffff" />
        <text x="770" y="124" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
          Merah Putih
        </text>

        {/* Meeting Room */}
        <rect
          x="485"
          y="48"
          width="184"
          height="190"
          rx="12"
          fill={isEvening ? '#0f172a' : '#e0f2fe'}
          stroke="#38bdf8"
          strokeDasharray="6 4"
          strokeWidth="2"
        />
        <text x="577" y="74" textAnchor="middle" fontSize="12" fontWeight="700" fill={textCol}>
          Ruang Rapat Kaca
        </text>
        <rect x="527" y="108" width="100" height="56" rx="8" fill="#78350f" />

        {/* Lounge & Galon */}
        <rect
          x="485"
          y="264"
          width="184"
          height="186"
          rx="12"
          fill={isEvening ? '#1e1b4b' : '#ecfdf5'}
          stroke={border}
          strokeWidth="1.5"
        />
        <text x="577" y="290" textAnchor="middle" fontSize="12" fontWeight="700" fill={textCol}>
          Lounge &amp; Galon Air
        </text>
        <circle cx="635" cy="336" r="14" fill="#38bdf8" opacity="0.85" />
        <text x="635" y="365" textAnchor="middle" fontSize="10" fill={textCol}>
          Galon
        </text>

        {/* Desks */}
        {(Object.entries(STATION_COORDS) as [AgentId, (typeof STATION_COORDS)[AgentId]][]).map(([id, pos]) => (
          <g key={id}>
            <rect
              x={pos.x - 68}
              y={pos.y - 34}
              width="136"
              height="68"
              rx="10"
              fill={isEvening ? '#0f172a' : '#ffffff'}
              stroke={border}
              strokeWidth="2"
            />
            <text x={pos.x} y={pos.y - 44} textAnchor="middle" fontSize="11" fontWeight="600" fill={textCol}>
              {pos.label}
            </text>
          </g>
        ))}

        {/* Active Animated Handoff Curve */}
        {activeEvent && STATION_COORDS[activeEvent.from] && STATION_COORDS[activeEvent.to] && (
          <g>
            {(() => {
              const s = STATION_COORDS[activeEvent.from];
              const t = STATION_COORDS[activeEvent.to];
              const mx = (s.x + t.x) / 2;
              const my = (s.y + t.y) / 2 - 48;
              const stroke = getEventStroke(activeEvent);
              const d = `M ${s.x} ${s.y} Q ${mx} ${my} ${t.x} ${t.y}`;
              return (
                <>
                  <path
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="4"
                    strokeDasharray="8 6"
                    markerEnd="url(#arrow-active)"
                  />
                  <circle r="8" fill={stroke}>
                    <animateMotion dur="1.4s" repeatCount="indefinite" path={d} />
                  </circle>
                </>
              );
            })()}
          </g>
        )}

        {/* Agents */}
        {agents.map((ag) => {
          const pos = STATION_COORDS[ag.id];
          const isActive = ag.status !== 'idle';
          return (
            <g
              key={ag.id}
              className="agent-2d-node"
              onClick={() => onSelectAgent(ag.id)}
              style={{ cursor: 'pointer' }}
            >
              <circle
                cx={pos.x}
                cy={pos.y}
                r={isActive ? 26 : 21}
                fill={ag.color}
                opacity={isActive ? 0.24 : 0.12}
              />
              <circle cx={pos.x} cy={pos.y} r="18" fill={ag.color} stroke="#ffffff" strokeWidth="2.5" />
              <text x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">
                {ag.id === 'mandor' ? 'A' : ag.id === 'developer' ? 'B' : ag.id === 'auditor' ? 'C' : 'D'}
              </text>
              <rect
                x={pos.x - 84}
                y={pos.y + 24}
                width="168"
                height="22"
                rx="6"
                fill={isEvening ? '#020617' : '#0f172a'}
                opacity="0.9"
              />
              <text x={pos.x} y={pos.y + 39} textAnchor="middle" fontSize="10" fill="#f8fafc">
                {ag.currentAction.slice(0, 28)}
                {ag.currentAction.length > 28 ? '…' : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

import React from 'react';
import {
  Activity,
  Box,
  Compass,
  Moon,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ProjectState, ProjectSummary, ThemeMode, ViewMode } from '../types';

interface TopHudProps {
  projects: ProjectSummary[];
  selectedProject: string;
  onSelectProject: (name: string) => void;
  state: ProjectState | null;
  sseConnected: boolean;
  liveRunActive: boolean;
  viewMode: ViewMode;
  onToggleViewMode: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartTour: () => void;
  onOpenLiveRun: () => void;
  replayMode: boolean;
  replayPlaying: boolean;
  replayIndex: number;
  replayTotal: number;
  replaySpeed: 1 | 2;
  onStartReplay: () => void;
  onToggleReplayPlay: () => void;
  onStepReplay: () => void;
  onExitReplay: () => void;
  onToggleReplaySpeed: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  projects,
  selectedProject,
  onSelectProject,
  state,
  sseConnected,
  liveRunActive,
  viewMode,
  onToggleViewMode,
  theme,
  onToggleTheme,
  onStartTour,
  onOpenLiveRun,
  replayMode,
  replayPlaying,
  replayIndex,
  replayTotal,
  replaySpeed,
  onStartReplay,
  onToggleReplayPlay,
  onStepReplay,
  onExitReplay,
  onToggleReplaySpeed,
}) => {
  const activeAgentCount = state ? state.agents.filter((a) => a.status !== 'idle').length : 0;
  const doneCount = state?.summary.doneCount ?? 0;
  const taskCount = state?.summary.taskCount ?? 0;
  const auditRounds = state?.summary.auditRounds ?? 0;
  const severeCount = state
    ? state.summary.totalFindings.critical + state.summary.totalFindings.high
    : 0;

  return (
    <header className="top-hud">
      <div className="hud-brand">
        <div className="brand-badge">3D</div>
        <div>
          <div className="brand-title">Ruang AI · Cozy 3D Office</div>
          <div className="brand-sub">
            <span
              className={`status-dot ${
                liveRunActive ? 'running' : replayMode ? 'replay' : sseConnected ? 'live' : 'offline'
              }`}
            />
            {liveRunActive
              ? 'LIVE GEMINI AI-TO-AI BERJALAN'
              : replayMode
                ? `REPLAY AUDIT (${Math.min(replayIndex + 1, replayTotal)}/${replayTotal})`
                : sseConnected
                  ? 'LIVE TERHUBUNG (SSE)'
                  : 'MENGHUBUNGKAN...'}
          </div>
        </div>
      </div>

      <div className="hud-chips">
        <label className="project-select-wrap" title="Pilih Proyek di Workspace">
          <span>Proyek:</span>
          <select
            aria-label="Pilih Proyek"
            value={selectedProject}
            onChange={(e) => onSelectProject(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <div className="stat-chip">
          <Activity size={14} />
          <span>
            Agen Aktif: <strong>{activeAgentCount}/4</strong>
          </span>
        </div>
        <div className="stat-chip">
          <span>
            Tugas: <strong>{doneCount}/{taskCount}</strong>
          </span>
        </div>
        <div className="stat-chip">
          <span>
            Putaran Audit: <strong>{auditRounds}</strong>
          </span>
        </div>
        <div className={`stat-chip ${severeCount > 0 ? 'warn' : 'ok'}`}>
          <span>
            Critical/High: <strong>{severeCount}</strong>
          </span>
        </div>
      </div>

      <div className="hud-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenLiveRun}
          disabled={liveRunActive}
          title="Jalankan uji kolaborasi nyata ke Google Gemini API"
        >
          <Sparkles size={15} />
          <span>{liveRunActive ? 'Sedang Live...' : 'Uji Live AI-to-AI'}</span>
        </button>

        {!replayMode ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onStartReplay}
            disabled={replayTotal === 0}
            title="Putar ulang alur komunikasi & audit langkah demi langkah"
          >
            <Play size={15} />
            <span>Replay Audit</span>
          </button>
        ) : (
          <div className="replay-controls">
            <button type="button" className="btn btn-secondary" onClick={onToggleReplayPlay}>
              {replayPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{replayPlaying ? 'Jeda' : 'Putar'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onStepReplay}
              title="Langkah berikutnya"
            >
              <SkipForward size={14} />
            </button>
            <button type="button" className="btn btn-secondary" onClick={onToggleReplaySpeed}>
              {replaySpeed}x
            </button>
            <button type="button" className="btn btn-ghost" onClick={onExitReplay}>
              Keluar
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onStartTour}
          title="Mulai panduan tur ruangan 3D & penjelasan fitur"
        >
          <Compass size={15} />
          <span>Room Tour</span>
        </button>

        {viewMode === '2d' && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onToggleViewMode}
            title="Kembali ke tampilan 3D Natural"
          >
            <Box size={15} />
            <span>3D Natural</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleTheme}
          title="Ganti suasana Siang / Malam"
        >
          {theme === 'day' ? <Moon size={15} /> : <Sun size={15} />}
          <span>{theme === 'day' ? 'Malam' : 'Siang'}</span>
        </button>
      </div>
    </header>
  );
};

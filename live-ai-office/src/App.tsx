import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Map as MapIcon, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { LiveOffice3D, type CameraPreset } from './scene3d/LiveOffice3D';
import { Floorplan2D } from './components/Floorplan2D';
import { TopHud } from './components/TopHud';
import { LiveFeedPanel } from './components/LiveFeedPanel';
import { AuditLogPanel } from './components/AuditLogPanel';
import { KanbanPanel } from './components/KanbanPanel';
import { AgentModal } from './components/AgentModal';
import { LiveRunModal } from './components/LiveRunModal';
import { createToastFromEvent, FeedbackToast, type ToastNotice } from './components/FeedbackToast';
import { RoomTourOverlay, TOUR_STEPS } from './components/RoomTourOverlay';
import type {
  AgentId,
  AgentState,
  HealthInfo,
  InteractivePropId,
  OfficeEvent,
  ProjectState,
  ProjectSummary,
  ScreenProjection,
  SidebarTab,
  ThemeMode,
  ViewMode,
} from './types';

const TOUR_STORAGE_KEY = 'ruang_ai_tour_done_v1';

const SHORT_NAME: Record<AgentId, string> = {
  mandor: 'Mandor',
  developer: 'Developer',
  auditor: 'Auditor',
  qa: 'Playwright QA',
};

const STATUS_ID: Record<AgentState['status'], string> = {
  idle: 'IDLE',
  working: 'KERJA',
  reviewing: 'AUDIT',
  revising: 'REVISI',
  testing: 'TES',
  meeting: 'RAPAT',
};

const PROP_INFO: Record<InteractivePropId, { name: string; color: string; hint: string }> = {
  cat: {
    name: 'Kucing Kantor',
    color: '#f59e0b',
    hint: 'Klik untuk menyapa kucing agar melompat ceria!',
  },
  whiteboard: {
    name: 'Papan Tulis Alur Kerja',
    color: '#06b6d4',
    hint: 'Klik untuk membuka tab Tugas & Spec proyek.',
  },
  bookshelf: {
    name: 'Rak Buku & Piala Audit',
    color: '#8b5cf6',
    hint: 'Klik untuk membuka Audit Log asli dari Gemini.',
  },
  pantry: {
    name: 'Pantry Kopi & Galon',
    color: '#38bdf8',
    hint: 'Klik untuk menyeduh kopi & mengaktifkan animasi uap hangat.',
  },
  meeting: {
    name: 'Meja Ruang Rapat',
    color: '#10b981',
    hint: 'Klik untuk memutar ulang animasi feedback terbaru.',
  },
  lamp: {
    name: 'Lampu Taman Studio',
    color: '#fbbf24',
    hint: 'Klik untuk mengganti suasana Siang ↔ Malam langsung dari 3D.',
  },
};

function deriveReplayAgents(baseAgents: AgentState[], visibleEvents: OfficeEvent[]): AgentState[] {
  const map = new Map<AgentId, AgentState>();
  for (const ag of baseAgents) {
    map.set(ag.id, {
      ...ag,
      status: 'idle',
      currentAction: 'Menunggu giliran pada Replay Audit...',
      sentCount: 0,
      receivedCount: 0,
    });
  }

  for (const ev of visibleEvents) {
    const sender = map.get(ev.from);
    const receiver = map.get(ev.to);
    if (sender) sender.sentCount += 1;
    if (receiver) receiver.receivedCount += 1;
  }

  const last = visibleEvents[visibleEvents.length - 1];
  if (last) {
    const fromAg = map.get(last.from);
    const toAg = map.get(last.to);
    if (fromAg) {
      fromAg.status = 'meeting';
      fromAg.currentAction = `Mengirim: ${last.title}`;
    }
    if (toAg) {
      toAg.status =
        last.type === 'revision_request' || last.type === 'qa_fail'
          ? 'revising'
          : last.type === 'code_submit' || last.type === 'revision_submit'
            ? 'reviewing'
            : last.type === 'audit_pass'
              ? 'testing'
              : 'working';
      toAg.currentAction = last.message;
    }
  }

  return Array.from(map.values());
}

export const App: React.FC = () => {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [projectState, setProjectState] = useState<ProjectState | null>(null);
  const [sseConnected, setSseConnected] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [webglWarning, setWebglWarning] = useState<string>('');
  const [theme, setTheme] = useState<ThemeMode>('day');
  const [cameraAngle, setCameraAngle] = useState<number>(41);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('feed');

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [hoveredAgentId, setHoveredAgentId] = useState<AgentId | null>(null);
  const [hoveredPropId, setHoveredPropId] = useState<InteractivePropId | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [latestArrivalId, setLatestArrivalId] = useState<string | null>(null);
  const [forceExpandEventId, setForceExpandEventId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [liveModalOpen, setLiveModalOpen] = useState<boolean>(false);

  // Guided Room Tour (auto-opens on first visit)
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return !window.localStorage.getItem(TOUR_STORAGE_KEY);
    } catch {
      return true;
    }
  });
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);

  // Replay state
  const [replayMode, setReplayMode] = useState<boolean>(false);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);
  const [replayIndex, setReplayIndex] = useState<number>(0);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<LiveOffice3D | null>(null);
  const bubbleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastTriggeredEventIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<ProjectState | null>(null);
  const displayedEventsRef = useRef<OfficeEvent[]>([]);

  const showToast = useCallback((nextToast: ToastNotice) => {
    setToast(nextToast);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load health & project list initially
  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      try {
        const [healthRes, projRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/projects'),
        ]);
        if (cancelled) return;
        let resolvedDefault = 'live-ai-office';
        if (healthRes.ok) {
          const healthData: HealthInfo = await healthRes.json();
          setHealth(healthData);
          if (healthData.defaultProject) {
            resolvedDefault = healthData.defaultProject;
          }
        }
        if (projRes.ok) {
          const data = await projRes.json();
          const list: ProjectSummary[] = data.projects || [];
          setProjects(list);
          if (list.length > 0) {
            if (list.some((p) => p.name === resolvedDefault)) {
              setSelectedProject((prev) => prev || resolvedDefault);
            } else {
              setSelectedProject((prev) => prev || list[0].name);
            }
          } else {
            setSelectedProject((prev) => prev || resolvedDefault);
          }
        } else {
          setSelectedProject((prev) => prev || resolvedDefault);
        }
      } catch {
        setSelectedProject((prev) => prev || 'live-ai-office');
      }
    };
    bootstrap();

    const healthInterval = setInterval(async () => {
      try {
        const r = await fetch('/api/health');
        if (r.ok) setHealth(await r.json());
      } catch {
        // ignore transient poll failure
      }
    }, 3500);

    return () => {
      cancelled = true;
      clearInterval(healthInterval);
    };
  }, []);

  // Subscribe to SSE stream for selected project
  useEffect(() => {
    if (!selectedProject) return;
    setSseConnected(false);
    setReplayMode(false);
    setReplayPlaying(false);
    setReplayIndex(0);
    lastTriggeredEventIdRef.current = null;

    const source = new EventSource(`/api/stream?project=${encodeURIComponent(selectedProject)}`);

    source.onopen = () => {
      setSseConnected(true);
    };

    source.addEventListener('state', (e) => {
      const nextState: ProjectState = JSON.parse((e as MessageEvent).data);
      setProjectState(nextState);
      latestStateRef.current = nextState;
      setSseConnected(true);
    });

    source.addEventListener('event', (e) => {
      const ev: OfficeEvent = JSON.parse((e as MessageEvent).data);
      setSelectedEventId(ev.id);
    });

    source.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      source.close();
    };
  }, [selectedProject]);

  const displayedEvents = useMemo(() => {
    const all = projectState?.events || [];
    if (!replayMode) return all;
    return all.slice(0, replayIndex + 1);
  }, [projectState, replayMode, replayIndex]);

  useEffect(() => {
    displayedEventsRef.current = displayedEvents;
  }, [displayedEvents]);

  const displayedAgents = useMemo(() => {
    const base = projectState?.agents || [];
    if (!replayMode) return base;
    return deriveReplayAgents(base, displayedEvents);
  }, [projectState, replayMode, displayedEvents]);

  const activeEvent = useMemo(() => {
    if (selectedEventId) {
      const found = displayedEvents.find((e) => e.id === selectedEventId);
      if (found) return found;
    }
    return displayedEvents[displayedEvents.length - 1] || null;
  }, [displayedEvents, selectedEventId]);

  const handleProjections = useCallback((projections: ScreenProjection[]) => {
    for (const p of projections) {
      const el = bubbleRefs.current[p.id];
      if (!el) continue;
      if (!p.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0) translate(-50%, -100%)`;
      }
    }
  }, []);

  const handleSelectProp = useCallback(
    (propId: InteractivePropId) => {
      if (propId === 'cat') {
        sceneRef.current?.triggerCatHop();
        showToast({
          id: `toast-cat-${Date.now()}`,
          kind: 'cat',
          badge: 'KUCING KANTOR',
          accent: 'amber',
          title: 'Meow~ Kucing Studio ikut menyemangati tim AI!',
          message: 'Kucing melompat senang. Anda bisa klik Papan Tulis, Rak Piala, Pantry, atau Lampu Taman juga.',
        });
      } else if (propId === 'whiteboard') {
        setSidebarTab('kanban');
        const st = latestStateRef.current;
        const done = st?.summary.doneCount ?? 0;
        const total = st?.summary.taskCount ?? 0;
        showToast({
          id: `toast-wb-${Date.now()}`,
          kind: 'cat',
          badge: 'PAPAN TULIS',
          accent: 'cyan',
          title: `Tab Tugas & Spec dibuka (${done}/${total} tugas selesai)`,
          message: 'Panel kanan kini menampilkan daftar tugas proyek dan spesifikasi SPEC.md.',
        });
      } else if (propId === 'bookshelf') {
        setSidebarTab('audit');
        const st = latestStateRef.current;
        const rounds = st?.summary.auditRounds ?? 0;
        const critHigh = (st?.summary.totalFindings.critical ?? 0) + (st?.summary.totalFindings.high ?? 0);
        showToast({
          id: `toast-book-${Date.now()}`,
          kind: 'cat',
          badge: 'RAK PIALA',
          accent: 'blue',
          title: `Audit Log dibuka (${rounds} putaran audit tercatat)`,
          message: `Menampilkan kritik asli Gemini Auditor dan verifikasi Playwright (${critHigh} temuan Critical/High terdokumentasi).`,
        });
      } else if (propId === 'pantry') {
        sceneRef.current?.triggerCoffeeBoost();
        showToast({
          id: `toast-pantry-${Date.now()}`,
          kind: 'cat',
          badge: 'PANTRY STUDIO',
          accent: 'green',
          title: 'Kopi espresso baru diseduh & air galon terisi!',
          message: 'Perhatikan animasi uap hangat yang naik lebih kencang di atas mesin kopi dan cangkir meja.',
        });
      } else if (propId === 'meeting') {
        sceneRef.current?.setCameraPreset('meeting');
        const latest = displayedEventsRef.current[displayedEventsRef.current.length - 1];
        if (latest) {
          sceneRef.current?.triggerHandoff(latest);
          showToast(createToastFromEvent(latest));
        }
      } else if (propId === 'lamp') {
        setTheme((prev) => {
          const next = prev === 'day' ? 'evening' : 'day';
          showToast({
            id: `toast-lamp-${Date.now()}`,
            kind: 'cat',
            badge: 'LAMPU TAMAN',
            accent: 'amber',
            title: next === 'evening' ? 'Suasana Malam Cozy Diaktifkan' : 'Suasana Siang Cerah Diaktifkan',
            message:
              next === 'evening'
                ? 'Lampu meja kerja dan lampu taman kini menyala hangat.'
                : 'Cahaya matahari pagi kembali menerangi studio.',
          });
          return next;
        });
      }
    },
    [showToast]
  );

  // Initialize True 3D 360° Office engine
  useEffect(() => {
    if (viewMode !== '3d' || !canvasRef.current) return;

    if (sceneRef.current) {
      sceneRef.current.dispose();
    }

    const engine = new LiveOffice3D(canvasRef.current, {
      onSelectAgent: (id) => setSelectedAgentId(id),
      onHoverAgent: (id) => setHoveredAgentId(id),
      onSelectProp: handleSelectProp,
      onHoverProp: (id) => setHoveredPropId(id),
      onProjections: handleProjections,
      onCameraAngle: (deg) => setCameraAngle(deg),
      onWebGLFallback: (reason) => {
        setWebglWarning(reason);
        setViewMode('2d');
      },
    });

    sceneRef.current = engine;
    engine.setTheme(theme);
    if (displayedAgents.length > 0) {
      engine.updateAgents(displayedAgents);
    }

    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, [viewMode, handleProjections, handleSelectProp]);

  useEffect(() => {
    sceneRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (displayedAgents.length > 0) {
      sceneRef.current?.updateAgents(displayedAgents);
    }
  }, [displayedAgents]);

  // Sync Room Tour camera preset, 3D beacon highlight & Step 3 demo handoff
  useEffect(() => {
    if (viewMode !== '3d' || !sceneRef.current) return;
    if (!tourOpen) {
      sceneRef.current.setTourHighlight(null);
      return;
    }

    const step = TOUR_STEPS[tourStepIndex];
    if (!step) return;
    sceneRef.current.setCameraPreset(step.preset);
    sceneRef.current.setTourHighlight(step.preset);

    if (step.id === 'feedback') {
      const latest = displayedEventsRef.current[displayedEventsRef.current.length - 1];
      if (latest) {
        sceneRef.current.triggerHandoff(latest);
        showToast(createToastFromEvent(latest));
      }
    } else if (step.id === 'cat-pantry') {
      sceneRef.current.triggerCatHop();
      sceneRef.current.triggerCoffeeBoost();
    }
  }, [tourOpen, tourStepIndex, viewMode, showToast]);

  // Single-source handoff animation + live toast notification on new event or replay step
  useEffect(() => {
    const latest = displayedEvents[displayedEvents.length - 1];
    if (!latest) return;
    if (lastTriggeredEventIdRef.current !== latest.id) {
      const hadPrevious = lastTriggeredEventIdRef.current !== null;
      lastTriggeredEventIdRef.current = latest.id;
      setSelectedEventId(latest.id);
      setLatestArrivalId(latest.id);
      sceneRef.current?.triggerHandoff(latest);
      if (hadPrevious || replayMode) {
        showToast(createToastFromEvent(latest));
      }
    }
  }, [displayedEvents, replayMode, showToast]);

  // Replay timer loop
  useEffect(() => {
    if (!replayMode || !replayPlaying || !projectState) return;
    const total = projectState.events.length;
    if (replayIndex >= total - 1) {
      setReplayPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setReplayIndex((idx) => Math.min(idx + 1, total - 1));
    }, replaySpeed === 2 ? 1500 : 2700);

    return () => clearTimeout(timer);
  }, [replayMode, replayPlaying, replayIndex, replaySpeed, projectState]);

  const finishTour = useCallback(() => {
    setTourOpen(false);
    sceneRef.current?.setTourHighlight(null);
    sceneRef.current?.setCameraPreset('overview');
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleStartTour = () => {
    if (viewMode !== '3d') setViewMode('3d');
    setTourStepIndex(0);
    setTourOpen(true);
  };

  const handleStartReplay = () => {
    if (!projectState || projectState.events.length === 0) return;
    lastTriggeredEventIdRef.current = null;
    setReplayMode(true);
    setReplayIndex(0);
    setReplayPlaying(true);
  };

  const handleStepReplay = () => {
    if (!projectState) return;
    setReplayPlaying(false);
    setReplayIndex((idx) => Math.min(idx + 1, projectState.events.length - 1));
  };

  const handleSelectFeedEvent = (ev: OfficeEvent) => {
    lastTriggeredEventIdRef.current = ev.id;
    setSelectedEventId(ev.id);
    setLatestArrivalId(ev.id);
    sceneRef.current?.triggerHandoff(ev);
    showToast(createToastFromEvent(ev));
  };

  const handleInspectFromToast = (ev: OfficeEvent) => {
    setSidebarTab('feed');
    setSelectedEventId(ev.id);
    setForceExpandEventId(ev.id);
    sceneRef.current?.triggerHandoff(ev);
  };

  const handlePreset = (preset: CameraPreset) => {
    sceneRef.current?.setCameraPreset(preset);
  };

  const handleStartLiveRun = async (payload: {
    project: string;
    taskPrompt: string;
    sampleCode: string;
    model: string;
  }) => {
    setReplayMode(false);
    setReplayPlaying(false);
    const res = await fetch('/api/live-run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menjalankan Live AI-to-AI');
    }
  };

  const selectedAgent = useMemo(
    () => displayedAgents.find((a) => a.id === selectedAgentId) || null,
    [displayedAgents, selectedAgentId]
  );

  const hoveredAgent = useMemo(
    () => displayedAgents.find((a) => a.id === hoveredAgentId) || null,
    [displayedAgents, hoveredAgentId]
  );

  const hoveredProp = hoveredPropId ? PROP_INFO[hoveredPropId] : null;

  return (
    <div className={`app-shell theme-${theme}`}>
      <TopHud
        projects={projects}
        selectedProject={selectedProject}
        onSelectProject={setSelectedProject}
        state={projectState}
        sseConnected={sseConnected}
        liveRunActive={Boolean(health?.liveRunActive)}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'day' ? 'evening' : 'day'))}
        onStartTour={handleStartTour}
        onOpenLiveRun={() => setLiveModalOpen(true)}
        replayMode={replayMode}
        replayPlaying={replayPlaying}
        replayIndex={replayIndex}
        replayTotal={projectState?.events.length || 0}
        replaySpeed={replaySpeed}
        onStartReplay={handleStartReplay}
        onToggleReplayPlay={() => setReplayPlaying((p) => !p)}
        onStepReplay={handleStepReplay}
        onExitReplay={() => {
          setReplayMode(false);
          setReplayPlaying(false);
        }}
        onToggleReplaySpeed={() => setReplaySpeed((s) => (s === 1 ? 2 : 1))}
      />

      <main className="workspace-grid">
        <section className="stage-panel" aria-label="Area Kantor Virtual 3D">
          {webglWarning && viewMode === '2d' && (
            <div className="webgl-banner">
              Mode Denah 2D aktif otomatis ({webglWarning}). Semua animasi kolaborasi tetap berjalan penuh.
            </div>
          )}

          {viewMode === '3d' ? (
            <div className="canvas-container">
              <canvas ref={canvasRef} className="office-canvas" data-testid="office-canvas-3d" />

              {/* Free 360° Camera Dock */}
              <div className="camera-dock" role="toolbar" aria-label="Kontrol Kamera 360 Derajat">
                <button
                  type="button"
                  className="dock-btn"
                  onClick={() => sceneRef.current?.rotateByDegrees(-45)}
                  title="Putar Kamera -45°"
                  aria-label="Putar Kiri 45 Derajat"
                >
                  <RotateCcw size={14} />
                </button>
                <span className="dock-dir-label" data-testid="camera-angle-label">
                  360° · {cameraAngle}°
                </span>
                <button
                  type="button"
                  className="dock-btn"
                  onClick={() => sceneRef.current?.rotateByDegrees(45)}
                  title="Putar Kamera +45°"
                  aria-label="Putar Kanan 45 Derajat"
                >
                  <RotateCw size={14} />
                </button>
                <span className="dock-sep" />
                <button type="button" className="dock-btn" onClick={() => handlePreset('overview')}>
                  Studio
                </button>
                <button type="button" className="dock-btn" onClick={() => handlePreset('desks')}>
                  Meja
                </button>
                <button type="button" className="dock-btn" onClick={() => handlePreset('cat')}>
                  Kucing
                </button>
                <span className="dock-sep" />
                <button
                  type="button"
                  className="dock-btn"
                  onClick={() => sceneRef.current?.zoomOut()}
                  title="Perkecil"
                  aria-label="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  type="button"
                  className="dock-btn"
                  onClick={() => sceneRef.current?.zoomIn()}
                  title="Perbesar"
                  aria-label="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  className="dock-btn dock-reset"
                  onClick={() => sceneRef.current?.resetCamera()}
                  title="Reset Kamera 3D"
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="dock-btn"
                  onClick={() => setViewMode('2d')}
                  title="Lihat Denah 2D"
                  aria-label="Denah 2D"
                >
                  <MapIcon size={13} />
                </button>
              </div>

              {/* Live Feedback Slide-In Toast */}
              <FeedbackToast
                toast={toast}
                onDismiss={() => setToast(null)}
                onInspectEvent={handleInspectFromToast}
              />

              {/* Guided Interactive Room Tour */}
              <RoomTourOverlay
                open={tourOpen}
                stepIndex={tourStepIndex}
                onPrev={() => setTourStepIndex((i) => Math.max(0, i - 1))}
                onNext={() => setTourStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                onSkip={finishTour}
                onFinishAndReplay={() => {
                  finishTour();
                  handleStartReplay();
                }}
              />

              {/* Compact Anti-Overlap Status Pills */}
              <div className="bubble-overlay-layer">
                {displayedAgents.map((ag) => (
                  <div
                    key={ag.id}
                    ref={(el) => {
                      bubbleRefs.current[ag.id] = el;
                    }}
                    className={`agent-pill-badge status-${ag.status}`}
                    onClick={() => setSelectedAgentId(ag.id)}
                    onMouseEnter={() => setHoveredAgentId(ag.id)}
                    onMouseLeave={() => setHoveredAgentId((prev) => (prev === ag.id ? null : prev))}
                    title={`${ag.name} — Klik untuk detail`}
                  >
                    <span className="bubble-dot" style={{ backgroundColor: ag.color }} />
                    <strong className="pill-name">{SHORT_NAME[ag.id]}</strong>
                    <span className="pill-status">{STATUS_ID[ag.status]}</span>
                  </div>
                ))}
              </div>

              {/* Non-overlapping Detail Card on Hover (Agents or Interactive Props) */}
              {!tourOpen && (hoveredAgent || hoveredProp) && (
                <div className="hover-detail-card" role="status">
                  {hoveredAgent ? (
                    <>
                      <div className="hover-detail-head">
                        <span className="bubble-dot" style={{ backgroundColor: hoveredAgent.color }} />
                        <strong>{hoveredAgent.name}</strong>
                        <span className="pill-status">{STATUS_ID[hoveredAgent.status]}</span>
                      </div>
                      <p className="hover-detail-text">{hoveredAgent.currentAction}</p>
                    </>
                  ) : hoveredProp ? (
                    <>
                      <div className="hover-detail-head">
                        <span className="bubble-dot" style={{ backgroundColor: hoveredProp.color }} />
                        <strong>{hoveredProp.name}</strong>
                        <span className="pill-status">INTERAKTIF</span>
                      </div>
                      <p className="hover-detail-text">{hoveredProp.hint}</p>
                    </>
                  ) : null}
                </div>
              )}

              <div className="orbit-hint">Drag 360° · Scroll Zoom · Klik Agen / Kucing / Papan / Rak</div>
            </div>
          ) : (
            <Floorplan2D
              agents={displayedAgents}
              activeEvent={activeEvent}
              theme={theme}
              onSelectAgent={(id) => setSelectedAgentId(id)}
            />
          )}

          {/* Active Handoff Banner at Bottom of Stage */}
          {activeEvent && (
            <div className="stage-ticker">
              <span className="ticker-badge">TRANSPARANSI ALUR</span>
              <span className="ticker-route">
                {activeEvent.from.toUpperCase()} ➔ {activeEvent.to.toUpperCase()}
              </span>
              <span className="ticker-text">{activeEvent.title}</span>
            </div>
          )}
        </section>

        <aside className="inspector-panel">
          <div className="tab-strip" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'feed'}
              className={`tab-btn ${sidebarTab === 'feed' ? 'active' : ''}`}
              onClick={() => setSidebarTab('feed')}
            >
              Alur Kolaborasi ({displayedEvents.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'audit'}
              className={`tab-btn ${sidebarTab === 'audit' ? 'active' : ''}`}
              onClick={() => setSidebarTab('audit')}
            >
              Audit Log ({projectState?.audits.length || 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'kanban'}
              className={`tab-btn ${sidebarTab === 'kanban' ? 'active' : ''}`}
              onClick={() => setSidebarTab('kanban')}
            >
              Tugas &amp; Spec
            </button>
          </div>

          {sidebarTab === 'feed' && (
            <LiveFeedPanel
              events={displayedEvents}
              selectedEventId={selectedEventId}
              latestArrivalId={latestArrivalId}
              forceExpandEventId={forceExpandEventId}
              onSelectEvent={handleSelectFeedEvent}
            />
          )}
          {sidebarTab === 'audit' && <AuditLogPanel audits={projectState?.audits || []} />}
          {sidebarTab === 'kanban' && (
            <KanbanPanel
              tasks={projectState?.tasks || []}
              agents={displayedAgents}
              specText={projectState?.specText || ''}
            />
          )}
        </aside>
      </main>

      <AgentModal
        agent={selectedAgent}
        events={displayedEvents}
        onClose={() => setSelectedAgentId(null)}
      />

      <LiveRunModal
        open={liveModalOpen}
        geminiConfigured={Boolean(health?.geminiConfigured)}
        selectedProject={selectedProject}
        onClose={() => setLiveModalOpen(false)}
        onStartRun={handleStartLiveRun}
      />
    </div>
  );
};

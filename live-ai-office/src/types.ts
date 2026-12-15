export type AgentId = 'mandor' | 'developer' | 'auditor' | 'qa';

export type AgentStatus =
  | 'working'
  | 'reviewing'
  | 'revising'
  | 'testing'
  | 'meeting'
  | 'idle';

export type EventType =
  | 'task_dispatch'
  | 'code_submit'
  | 'audit_feedback'
  | 'revision_request'
  | 'revision_submit'
  | 'audit_pass'
  | 'qa_pass'
  | 'qa_fail'
  | 'error';

export type ThemeMode = 'day' | 'evening';
export type ViewMode = '3d' | '2d';
export type SidebarTab = 'feed' | 'audit' | 'kanban';
export type RotationDir = 0 | 1 | 2 | 3;
export type InteractivePropId =
  | 'cat'
  | 'whiteboard'
  | 'bookshelf'
  | 'pantry'
  | 'meeting'
  | 'lamp';

export interface AgentState {
  id: AgentId;
  name: string;
  role: string;
  skill: string;
  defaultModel: string;
  activeModel: string;
  color: string;
  zone: string;
  status: AgentStatus;
  currentAction: string;
  lastPeer: AgentId | null;
  sentCount: number;
  receivedCount: number;
  lastEventAt: string | null;
}

export interface OfficeEvent {
  id: string;
  ts: string;
  project: string;
  from: AgentId;
  to: AgentId;
  type: EventType;
  title: string;
  message: string;
  rawDetail?: string;
  severity?: 'info' | 'low' | 'medium' | 'high' | 'critical' | 'pass';
  round?: number;
  model?: string;
  taskRef?: string;
  runId?: string;
}

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface AuditRound {
  id: string;
  heading: string;
  roundNumber: number;
  timestamp: string;
  model: string;
  continuationId: string;
  statusGemini: string;
  statusPlaywright: string;
  severity: SeverityCounts;
  playwrightErrors: number;
  rawGeminiFeedback: string;
  rawPlaywrightOutput: string;
  followUps: string[];
}

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  raw: string;
}

export interface ProjectSummary {
  name: string;
  hasTasks: boolean;
  hasAuditLog: boolean;
  hasSpec: boolean;
  hasEvents: boolean;
  taskCount: number;
  doneCount: number;
  auditRounds: number;
  updatedAt: string;
}

export interface ProjectState {
  project: string;
  specText: string;
  tasks: TaskItem[];
  audits: AuditRound[];
  events: OfficeEvent[];
  isSynthesized: boolean;
  agents: AgentState[];
  summary: {
    taskCount: number;
    doneCount: number;
    auditRounds: number;
    eventCount: number;
    totalFindings: SeverityCounts;
  };
  fetchedAt: string;
}

export interface HealthInfo {
  ok: boolean;
  service: string;
  defaultProject?: string;
  geminiConfigured: boolean;
  liveRunActive: boolean;
  activeRunId: string | null;
  workspaceRoot: string;
  now: string;
}

export interface ScreenProjection {
  id: AgentId;
  x: number;
  y: number;
  visible: boolean;
}

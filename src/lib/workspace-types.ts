/**
 * Mirror of the extension's workspace types (tab-wise/src/types/workspace.ts).
 * Duplicated on purpose until a shared package / real API exists.
 * Treat anything received from the extension as untrusted input when rendering.
 */
export interface WorkspaceResource {
  id: string;
  kind: "tab" | "link";
  url: string;
  title?: string;
  pinned?: boolean;
  remark?: string;
  addedAt: number;
}

export interface WorkspaceNote {
  id: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceContext {
  currentFocus: string;
  nextAction: string;
  blockers: string;
  waitingOn: string;
}

/** Auto-captured by the extension when the window was closed (tab state only). */
export interface LastLeft {
  at: number;
  reason: "window_closed" | "browser_closed";
  tabs: { url: string; title?: string; pinned?: boolean }[];
  lastActive?: { url: string; title?: string };
}

export type ActivityType = "created" | "added" | "left" | "resumed" | "note";

export interface ActivityEvent {
  at: number;
  type: ActivityType;
  count?: number;
  label?: string;
  via?: "manual" | "menu" | "shortcut" | "suggestion";
}

export interface Workspace {
  id: string;
  schemaVersion: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
  archived?: boolean;
  origin?: "manual" | "auto";
  lastLeft?: LastLeft;
  context: WorkspaceContext;
  resources: WorkspaceResource[];
  notes: WorkspaceNote[];
  /** Newest first. */
  activity?: ActivityEvent[];
}

"use client";

import * as React from "react";

import { fetchWorkspaces, pingExtension, type BridgeError } from "@/lib/extension-bridge";
import type { Workspace } from "@/lib/workspace-types";

export type WorkspacesState =
  | { status: "loading" }
  | {
      status: "ready";
      workspaces: Workspace[];
      extensionVersion?: string;
    }
  /** The extension couldn't be reached. There is no fallback data: we show how to connect. */
  | { status: "unavailable"; reason: BridgeError };

function sortWorkspaces(list: Workspace[]): Workspace[] {
  return [...list].sort((a, b) => {
    if (!!a.archived !== !!b.archived) return a.archived ? 1 : -1;
    return Math.max(b.updatedAt, b.lastOpenedAt ?? 0) - Math.max(a.updatedAt, a.lastOpenedAt ?? 0);
  });
}

/**
 * Loads real workspaces from the extension. If it isn't reachable we report why (no
 * made-up data). Refreshes when the tab regains focus so edits made
 * in the side panel show up without a manual reload.
 */
export function useWorkspaces(): WorkspacesState & { reload: () => void } {
  const [state, setState] = React.useState<WorkspacesState>({ status: "loading" });
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      const ping = await pingExtension();
      if (cancelled) return;
      if (!ping.ok) {
        setState({ status: "unavailable", reason: ping.error });
        return;
      }
      const res = await fetchWorkspaces();
      if (cancelled) return;
      if (!res.ok) {
        setState({ status: "unavailable", reason: res.error });
        return;
      }
      setState({
        status: "ready",
        workspaces: sortWorkspaces(res.data),
        extensionVersion: ping.data.version,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [tick]);

  React.useEffect(() => {
    const onFocus = () => setTick((t) => t + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  return { ...state, reload };
}

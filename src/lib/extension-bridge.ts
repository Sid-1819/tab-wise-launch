import type { Workspace } from "@/lib/workspace-types";

/**
 * Talks to the TabWise Chrome extension via `externally_connectable`.
 * Contract mirrors tab-wise/src/lib/external-api.ts — keep them in sync.
 *
 * Extension ID: the Chrome Web Store ID by default. For an unpacked dev build
 * set NEXT_PUBLIC_TABWISE_EXTENSION_ID (chrome://extensions shows the ID).
 */
export const EXTENSION_ID =
  process.env.NEXT_PUBLIC_TABWISE_EXTENSION_ID || "ohpilcjcbejponkajcccllodpgcnnlpg";

const TIMEOUT_MS = 4000;

type ChromeRuntime = {
  sendMessage: (id: string, message: unknown, cb: (response: unknown) => void) => void;
  lastError?: { message?: string };
};

function runtime(): ChromeRuntime | null {
  const c = (globalThis as { chrome?: { runtime?: ChromeRuntime } }).chrome;
  return c?.runtime && typeof c.runtime.sendMessage === "function" ? c.runtime : null;
}

export type BridgeError =
  | "no_chrome" // not Chrome / API unavailable
  | "no_extension" // extension not installed or not reachable from this origin
  | "timeout"
  | "bad_request"
  | "not_found"
  | "internal"
  | "disabled"; // the user turned website access off in the extension

export type BridgeResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: BridgeError; message?: string };

function send<T>(
  message: unknown,
  pick: (r: Record<string, unknown>) => T | null,
): Promise<BridgeResult<T>> {
  const rt = runtime();
  if (!rt) return Promise.resolve({ ok: false, error: "no_chrome" });

  return new Promise((resolve) => {
    let settled = false;
    const done = (r: BridgeResult<T>) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };
    const timer = setTimeout(() => done({ ok: false, error: "timeout" }), TIMEOUT_MS);

    try {
      rt.sendMessage(EXTENSION_ID, message, (response) => {
        clearTimeout(timer);
        // lastError is set when the extension is missing or the origin isn't allowed.
        if (rt.lastError || response == null) {
          done({ ok: false, error: "no_extension", message: rt.lastError?.message });
          return;
        }
        const r = response as Record<string, unknown>;
        if (r.ok !== true) {
          const err = r.error;
          done({
            ok: false,
            error:
              err === "bad_request" ||
              err === "not_found" ||
              err === "internal" ||
              err === "disabled"
                ? err
                : "internal",
            message: typeof r.message === "string" ? r.message : undefined,
          });
          return;
        }
        const data = pick(r);
        done(
          data === null
            ? { ok: false, error: "internal", message: "Unexpected response" }
            : { ok: true, data },
        );
      });
    } catch (e) {
      clearTimeout(timer);
      done({
        ok: false,
        error: "no_extension",
        message: e instanceof Error ? e.message : undefined,
      });
    }
  });
}

export function pingExtension() {
  return send<{ version: string }>({ type: "ping" }, (r) =>
    typeof r.version === "string" ? { version: r.version } : null,
  );
}

export function fetchWorkspaces() {
  return send<Workspace[]>({ type: "getWorkspaces" }, (r) =>
    Array.isArray(r.workspaces) ? (r.workspaces as Workspace[]) : null,
  );
}

export function restoreWorkspace(workspaceId: string, target: "new" | "current" = "new") {
  return send<{ opened: number; skipped: number }>(
    { type: "restoreWorkspace", workspaceId, target },
    (r) =>
      typeof r.opened === "number" && typeof r.skipped === "number"
        ? { opened: r.opened, skipped: r.skipped }
        : null,
  );
}

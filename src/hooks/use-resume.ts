"use client";

import * as React from "react";

import { restoreWorkspace } from "@/lib/extension-bridge";

export interface ResumeMessage {
  text: string;
  error: boolean;
}

/** Opens a workspace's tabs in a new window via the extension and reports the outcome. */
export function useResume(onDone?: () => void) {
  const [openingId, setOpeningId] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<(ResumeMessage & { id: string }) | null>(null);

  const resume = React.useCallback(
    async (id: string) => {
      setOpeningId(id);
      setMessage(null);
      const res = await restoreWorkspace(id, "new");
      setOpeningId(null);
      if (!res.ok) {
        setMessage({ id, text: `Couldn't open it: ${res.error.replace("_", " ")}.`, error: true });
        return;
      }
      setMessage(
        res.data.opened === 0
          ? { id, text: "Nothing to open — this workspace has no web resources yet.", error: true }
          : {
              id,
              text: `Opened ${res.data.opened} tab${res.data.opened === 1 ? "" : "s"} in a new window.`,
              error: false,
            },
      );
      onDone?.();
    },
    [onDone],
  );

  return { openingId, message, resume };
}

import { Chrome, PlugZap, Plug } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CHROME_WEB_STORE_URL } from "@/lib/constants";
import type { BridgeError } from "@/lib/extension-bridge";
import type { WorkspacesState } from "@/hooks/use-workspaces";

/** One quiet line when the extension is connected. Renders nothing otherwise. */
export function SourceNotice({ state }: { state: WorkspacesState }) {
  if (state.status !== "ready") return null;
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      <PlugZap className="size-3.5 text-primary" />
      Connected to your Tab Wise extension
      {state.extensionVersion ? ` v${state.extensionVersion}` : ""}. Showing workspaces stored in
      this browser.
    </p>
  );
}

const REASONS: Record<BridgeError, { title: string; body: string }> = {
  no_chrome: {
    title: "Open this page in Chrome",
    body: "Your workspaces live in the Tab Wise extension, and this browser can't talk to it. Open the dashboard in Chrome (or another Chromium browser with the extension).",
  },
  no_extension: {
    title: "Connect the Tab Wise extension",
    body: "We couldn't reach the extension. Install or update Tab Wise to the latest version, then reload this page. Your workspaces never leave your browser.",
  },
  disabled: {
    title: "Website access is turned off",
    body: "You switched off website access in the extension. Open the Tab Wise panel, click the shield icon (Privacy & data), turn on “Let the Tab Wise website see my workspaces”, then retry.",
  },
  timeout: {
    title: "The extension didn't respond",
    body: "It may be busy or restarting. Try again in a moment.",
  },
  bad_request: {
    title: "Something went wrong talking to the extension",
    body: "Try reloading the page. If it keeps happening, update the extension to the latest version.",
  },
  not_found: {
    title: "Something went wrong talking to the extension",
    body: "Try reloading the page. If it keeps happening, update the extension to the latest version.",
  },
  internal: {
    title: "The extension ran into a problem",
    body: "Try again. If it keeps happening, update the extension or send us feedback.",
  },
};

/** Shown instead of data when the extension can't be reached. There is no sample data. */
export function ConnectPrompt({ reason, onRetry }: { reason: BridgeError; onRetry: () => void }) {
  const copy = REASONS[reason] ?? REASONS.internal;
  return (
    <div
      data-testid="connect-prompt"
      className="rounded-lg border border-dashed border-hairline p-8 text-center sm:p-12"
    >
      <Plug className="mx-auto mb-4 size-6 text-muted-foreground" />
      <h2 className="font-display text-2xl">{copy.title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{copy.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={onRetry}>Retry</Button>
        {reason !== "disabled" ? (
          <Button asChild variant="outline">
            <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noreferrer">
              <Chrome className="size-4" />
              Get the extension
            </a>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

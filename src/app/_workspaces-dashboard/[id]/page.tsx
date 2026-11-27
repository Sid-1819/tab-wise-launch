"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  ExternalLink,
  ExternalLinkIcon,
  Globe,
} from "lucide-react";

import { ConnectPrompt, SourceNotice } from "@/components/app/source-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { buildBrief } from "@/lib/workspace-brief";
import { useResume } from "@/hooks/use-resume";
import {
  AttentionIcon,
  SiteAvatar,
  Spark,
  StatusChip,
  Tile,
  Timeline,
} from "@/components/app/pulse";
import { hostnameOf, safeHref, timeAgo } from "@/lib/format";
import { activeDays, dailyCounts, lastTouched } from "@/lib/workspace-activity";
import { attention, domainBreakdown, timeline } from "@/lib/workspace-insights";
import { cn } from "@/lib/utils";
import type { Workspace, WorkspaceContext } from "@/lib/workspace-types";

const FIELDS: { key: keyof WorkspaceContext; label: string }[] = [
  { key: "currentFocus", label: "Current focus" },
  { key: "blockers", label: "Blocked by" },
  { key: "waitingOn", label: "Waiting on" },
];

export default function WorkspaceDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id ?? "");
  const state = useWorkspaces();
  const { openingId, message, resume } = useResume(() => state.reload());

  const ws = state.status === "ready" ? state.workspaces.find((w) => w.id === id) : undefined;
  const opening = openingId === id;

  const [copied, setCopied] = React.useState(false);
  async function copyBrief() {
    if (!ws) return;
    try {
      await navigator.clipboard.writeText(buildBrief(ws));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Couldn't copy. Your browser blocked clipboard access.");
    }
  }
  const [copyError, setCopyError] = React.useState<string | null>(null);

  function openInBrowser() {
    void resume(id);
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/app">
          <ArrowLeft className="size-4" />
          All workspaces
        </Link>
      </Button>

      <SourceNotice state={state} />

      {state.status === "loading" ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : state.status === "unavailable" ? (
        <ConnectPrompt reason={state.reason} onRetry={state.reload} />
      ) : !ws ? (
        <div className="rounded-lg border border-dashed border-hairline p-10 text-center text-muted-foreground">
          Workspace not found. It may have been deleted, or it lives in a different browser.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl">{ws.name}</h1>
            {ws.archived ? (
              <Badge variant="secondary">Archived</Badge>
            ) : (
              <StatusChip workspace={ws} />
            )}
          </div>

          <section className="rounded-lg border border-primary/30 bg-primary/5 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pick up where you left off
            </p>
            {ws.lastLeft ? (
              <p className="mt-2 text-sm text-muted-foreground">
                You left {timeAgo(ws.lastLeft.at)}
                {ws.lastLeft.lastActive ? (
                  <>
                    {" "}
                    · last on{" "}
                    <span className="text-foreground">
                      {ws.lastLeft.lastActive.title || hostnameOf(ws.lastLeft.lastActive.url)}
                    </span>
                  </>
                ) : null}
              </p>
            ) : null}
            <p className="mt-2 text-lg">
              {ws.context.nextAction || "No next action set yet. Add one from the side panel."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button onClick={openInBrowser} disabled={opening}>
                <ExternalLink className="size-4" />
                {opening
                  ? "Opening…"
                  : ws.lastLeft
                    ? `Resume (${ws.lastLeft.tabs.length} tabs)`
                    : "Open in browser"}
              </Button>
              <Button variant="outline" onClick={copyBrief}>
                {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
                {copied ? "Copied" : "Copy brief"}
              </Button>
              {copyError ? <span className="text-sm text-destructive">{copyError}</span> : null}
              {message && message.id === id ? (
                <span
                  role="status"
                  className={
                    message.error ? "text-sm text-destructive" : "text-sm text-muted-foreground"
                  }
                >
                  {message.text}
                </span>
              ) : null}
            </div>
          </section>

          <PulseSection ws={ws} />

          <section className="grid gap-4 sm:grid-cols-3">
            {FIELDS.map((f) => (
              <div key={f.key} className="rounded-lg border border-hairline/70 bg-card p-4">
                <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {f.label}
                </h2>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                  {ws.context[f.key] || <span className="text-muted-foreground">—</span>}
                </p>
              </div>
            ))}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-medium">Resources ({ws.resources.length})</h2>
            {ws.resources.length === 0 ? (
              <p className="text-sm text-muted-foreground">No resources saved yet.</p>
            ) : (
              <ul className="divide-y divide-hairline/70 rounded-lg border border-hairline/70 bg-card">
                {ws.resources.map((r) => {
                  const href = safeHref(r.url);
                  const content = (
                    <>
                      <Globe className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{r.title || r.url}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {hostnameOf(r.url)}
                        </span>
                      </span>
                      {href ? (
                        <ExternalLinkIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      ) : null}
                    </>
                  );
                  return (
                    <li key={r.id}>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                        >
                          {content}
                        </a>
                      ) : (
                        <div className="flex items-center gap-3 px-4 py-3">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-medium">Notes ({ws.notes.length})</h2>
            {ws.notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            ) : (
              <ul className="space-y-3">
                {ws.notes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-hairline/70 bg-card p-4">
                    <p className="whitespace-pre-wrap break-words text-sm">{n.body}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{timeAgo(n.updatedAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function PulseSection({ ws }: { ws: Workspace }) {
  const days = dailyCounts(ws, 14);
  const { top, other, sites } = domainBreakdown(ws, 5);
  const attn = attention(ws).filter((a) => a.kind !== "no_next");
  const total = Math.max(1, ws.resources.length);
  return (
    <section aria-label="Pulse" className="space-y-4" data-testid="pulse">
      {attn.length > 0 ? (
        <ul className="space-y-2">
          {attn.map((a) => (
            <li
              key={a.kind}
              className={cn(
                "flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
                a.kind === "blocked"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-amber-500/10 text-amber-800 dark:text-amber-300",
              )}
            >
              <AttentionIcon kind={a.kind} className="mt-0.5 size-4 shrink-0" />
              <span className="break-words">{a.text}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Pages" value={ws.resources.length} />
        <Tile label="Sites" value={sites} />
        <Tile label="Notes" value={ws.notes.length} />
        <Tile label="Active days" value={activeDays(ws)} hint="last 30 days" />
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <div className="space-y-5 rounded-lg border border-hairline/70 bg-card p-5 md:col-span-3">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-medium">Activity</h2>
              <span className="text-xs text-muted-foreground">
                touched {timeAgo(lastTouched(ws))}
              </span>
            </div>
            <Spark values={days} height={48} />
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>14 days ago</span>
              <span>today</span>
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-sm font-medium">Where the pages are</h2>
            {top.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pages saved yet.</p>
            ) : (
              <>
                <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  {top.map((d, i) => (
                    <span
                      key={d.host}
                      className="h-full bg-primary"
                      style={{ width: `${(d.count / total) * 100}%`, opacity: 1 - i * 0.16 }}
                    />
                  ))}
                </div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {top.map((d) => (
                    <li
                      key={d.host}
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline/70 py-0.5 pl-1 pr-2.5 text-xs"
                    >
                      <SiteAvatar host={d.host} />
                      {d.host} <span className="text-muted-foreground">{d.count}</span>
                    </li>
                  ))}
                  {other > 0 ? (
                    <li className="rounded-full border border-hairline/70 px-2.5 py-0.5 text-xs text-muted-foreground">
                      +{other} more
                    </li>
                  ) : null}
                </ul>
              </>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-hairline/70 bg-card p-5 md:col-span-2">
          <h2 className="mb-3 text-sm font-medium">Recently</h2>
          <Timeline items={timeline(ws, 8)} />
        </div>
      </div>
    </section>
  );
}

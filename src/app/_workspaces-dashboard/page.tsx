"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, Layers } from "lucide-react";

import {
  AttentionIcon,
  RhythmGrid,
  SiteAvatar,
  Spark,
  StatusChip,
  Tile,
} from "@/components/app/pulse";
import { ConnectPrompt, SourceNotice } from "@/components/app/source-notice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useResume } from "@/hooks/use-resume";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { hostnameOf, timeAgo } from "@/lib/format";
import { dailyCounts, lastTouched } from "@/lib/workspace-activity";
import { attention, domainBreakdown, overview, pickResume, rhythm } from "@/lib/workspace-insights";
import type { Workspace } from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 5
    ? "Burning the midnight oil"
    : h < 12
      ? "Good morning"
      : h < 18
        ? "Good afternoon"
        : "Good evening";
}

export default function WorkspacesPage() {
  const state = useWorkspaces();
  const { openingId, message, resume } = useResume(state.reload);
  const all: Workspace[] = state.status === "ready" ? state.workspaces : [];
  const live = all.filter((w) => !w.archived);
  const hero = pickResume(all);
  const stats = overview(all);
  const attn = live
    .flatMap((w) =>
      attention(w)
        .filter((a) => a.kind !== "no_next")
        .map((a) => ({ w, a })),
    )
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {state.status === "ready" ? (
        <div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl">{greeting()}.</h1>
        </div>
      ) : (
        <h1 className="font-display text-3xl md:text-4xl">Your workspaces</h1>
      )}

      <SourceNotice state={state} />

      {state.status === "loading" ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : state.status === "unavailable" ? (
        <ConnectPrompt reason={state.reason} onRetry={state.reload} />
      ) : live.length === 0 ? (
        <div
          data-testid="empty-state"
          className="rounded-lg border border-dashed border-hairline p-8 sm:p-10"
        >
          <Layers className="mb-4 size-6 text-muted-foreground" />
          <h2 className="font-display text-2xl">Your extension is connected. Nothing here yet.</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            A workspace is one project: the pages it needs, your notes, and your next step. Start
            one from the Tab Wise panel in Chrome and it shows up here.
          </p>
          <ol className="mt-5 max-w-xl list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Open the Tab Wise panel and switch to Workspaces.</li>
            <li>
              Save a window that holds one project (Tab Wise will offer), or right-click any page
              and add it.
            </li>
            <li>Write the next step, then close the window. Come back and pick it up.</li>
          </ol>
          <Button className="mt-6" variant="outline" onClick={state.reload}>
            Refresh
          </Button>
        </div>
      ) : (
        <>
          {hero ? (
            <section
              data-testid="resume-hero"
              className="rounded-xl border border-primary/30 bg-primary/5 p-6"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pick up where you left off
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl md:text-3xl">{hero.name}</h2>
                <StatusChip workspace={hero} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {hero.lastLeft
                  ? `You left ${timeAgo(hero.lastLeft.at)}${
                      hero.lastLeft.lastActive
                        ? ` · last on ${hero.lastLeft.lastActive.title || hostnameOf(hero.lastLeft.lastActive.url)}`
                        : ""
                    }`
                  : `Last touched ${timeAgo(lastTouched(hero))}`}
              </p>
              <p className="mt-3 text-lg">
                {hero.context.nextAction || "No next action set yet. Add one from the side panel."}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button onClick={() => resume(hero.id)} disabled={openingId === hero.id}>
                  <ExternalLink className="size-4" />
                  {openingId === hero.id
                    ? "Opening…"
                    : hero.lastLeft
                      ? `Resume (${hero.lastLeft.tabs.length} tabs)`
                      : "Open in browser"}
                </Button>
                <Button asChild variant="ghost">
                  <Link href={`/app/${encodeURIComponent(hero.id)}`}>
                    Details <ArrowRight className="size-4" />
                  </Link>
                </Button>
                {message && message.id === hero.id ? (
                  <span
                    role="status"
                    className={cn(
                      "text-sm",
                      message.error ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {message.text}
                  </span>
                ) : null}
              </div>
            </section>
          ) : null}

          <section aria-label="Overview" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Active projects" value={stats.active} hint={`of ${stats.live}`} />
            <Tile label="Pages saved" value={stats.pages} />
            <Tile label="Notes" value={stats.notes} />
            <Tile
              label="Need attention"
              value={stats.needAttention}
              hint={stats.needAttention ? "see below" : "all clear"}
            />
          </section>

          <section className="grid gap-4 md:grid-cols-5">
            <div
              className="rounded-lg border border-hairline/70 bg-card p-5 md:col-span-3"
              data-testid="attention"
            >
              <h2 className="text-sm font-medium">Needs attention</h2>
              {attn.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Nothing is blocked or going cold. Nice.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-hairline/70">
                  {attn.map(({ w, a }, i) => (
                    <li key={`${w.id}-${a.kind}-${i}`}>
                      <Link
                        href={`/app/${encodeURIComponent(w.id)}`}
                        className="flex items-start gap-3 py-2.5 text-sm transition-colors hover:text-primary"
                      >
                        <AttentionIcon
                          kind={a.kind}
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            a.kind === "blocked"
                              ? "text-destructive"
                              : "text-amber-600 dark:text-amber-400",
                          )}
                        />
                        <span className="min-w-0">
                          <span className="font-medium">{w.name}</span>
                          <span className="block break-words text-muted-foreground">{a.text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-lg border border-hairline/70 bg-card p-5 md:col-span-2">
              <h2 className="text-sm font-medium">Your rhythm</h2>
              <p className="mb-3 mt-0.5 text-xs text-muted-foreground">
                Activity across projects, last 4 weeks
              </p>
              <RhythmGrid values={rhythm(all, 28)} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-medium">Your projects</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {all.map((ws) => {
                const { top, sites } = domainBreakdown(ws, 4);
                return (
                  <li key={ws.id}>
                    <Link
                      href={`/app/${encodeURIComponent(ws.id)}`}
                      className={cn(
                        "group flex h-full flex-col rounded-lg border border-hairline/70 bg-card p-4 transition-colors hover:bg-muted/50",
                        ws.archived && "opacity-60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="truncate font-medium">{ws.name}</h3>
                        {ws.archived ? (
                          <span className="text-xs text-muted-foreground">Archived</span>
                        ) : (
                          <StatusChip workspace={ws} className="shrink-0" />
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                        {ws.context.nextAction
                          ? `Next: ${ws.context.nextAction}`
                          : "No next action set"}
                      </p>
                      <Spark values={dailyCounts(ws, 14)} height={28} className="mt-3" />
                      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          {top.map((d) => (
                            <SiteAvatar key={d.host} host={d.host} />
                          ))}
                          <span className="ml-1">
                            {ws.resources.length} page{ws.resources.length === 1 ? "" : "s"} ·{" "}
                            {sites} site
                            {sites === 1 ? "" : "s"}
                          </span>
                        </span>
                        <span>{timeAgo(lastTouched(ws))}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

import { AlertTriangle, Clock, Hourglass, Moon, StickyNote } from "lucide-react";

import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import type { Workspace } from "@/lib/workspace-types";
import { workspaceStatus, type WorkspaceStatus } from "@/lib/workspace-activity";
import { STATUS_LABEL, type AttentionKind, type TimelineItem } from "@/lib/workspace-insights";

const STATUS_STYLE: Record<WorkspaceStatus, string> = {
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  cooling: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  stale: "bg-muted text-muted-foreground",
};
const DOT_STYLE: Record<WorkspaceStatus, string> = {
  active: "bg-emerald-500",
  cooling: "bg-amber-500",
  stale: "bg-muted-foreground/50",
};

export function StatusChip({ workspace, className }: { workspace: Workspace; className?: string }) {
  const s = workspaceStatus(workspace);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        STATUS_STYLE[s],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", DOT_STYLE[s])} aria-hidden />
      {STATUS_LABEL[s]}
    </span>
  );
}

/** Bar strip of recent activity. Decorative; callers also show the numbers as text. */
export function Spark({
  values,
  height = 20,
  className,
}: {
  values: number[];
  height?: number;
  className?: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div className={cn("flex items-end gap-0.5", className)} style={{ height }} aria-hidden>
      {values.map((v, i) => (
        <span
          key={i}
          className={cn("w-full rounded-[2px]", v > 0 ? "bg-primary" : "bg-muted")}
          style={{
            height: v > 0 ? Math.max(4, Math.round((v / max) * height)) : 2,
            opacity: v > 0 ? 0.45 + 0.55 * (v / max) : 1,
          }}
        />
      ))}
    </div>
  );
}

/** Letter avatar (no third-party favicon requests from the website). */
export function SiteAvatar({ host, className }: { host: string; className?: string }) {
  let hue = 0;
  for (const c of host) hue = (hue * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-semibold uppercase text-white",
        className,
      )}
      style={{ backgroundColor: `hsl(${hue} 45% 42%)` }}
    >
      {host.replace(/^www\./, "").charAt(0)}
    </span>
  );
}

export function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-hairline/70 bg-card p-4">
      <div className="font-display text-3xl leading-none">{value}</div>
      <div className="mt-2 text-sm text-muted-foreground">{label}</div>
      {hint ? <div className="mt-0.5 text-xs text-muted-foreground/80">{hint}</div> : null}
    </div>
  );
}

const ATTN_ICON: Record<AttentionKind, typeof Clock> = {
  blocked: AlertTriangle,
  waiting: Hourglass,
  stale: Moon,
  cooling: Clock,
  no_next: StickyNote,
};

export function AttentionIcon({ kind, className }: { kind: AttentionKind; className?: string }) {
  const Icon = ATTN_ICON[kind];
  return <Icon className={className} aria-hidden />;
}

/** 4 weeks x 7 days grid; intensity = activity that day across all projects. */
export function RhythmGrid({ values, now = Date.now() }: { values: number[]; now?: number }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <div>
      <div
        className="grid grid-cols-7 gap-1.5"
        role="img"
        aria-label={`${total} actions over the last ${values.length} days`}
      >
        {values.map((v, i) => {
          const d = new Date(now);
          d.setDate(d.getDate() - (values.length - 1 - i));
          return (
            <span
              key={i}
              title={`${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${v}`}
              className={cn("h-6 rounded-[4px]", v > 0 ? "bg-primary" : "bg-muted")}
              style={{ opacity: v > 0 ? 0.25 + 0.75 * (v / max) : 0.6 }}
            />
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{values.length} days ago</span>
        <span>today</span>
      </div>
    </div>
  );
}

export function Timeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0)
    return (
      <p className="text-sm text-muted-foreground">Nothing yet. Activity shows up as you work.</p>
    );
  return (
    <ol className="relative space-y-3 border-l border-hairline pl-4">
      {items.map((e, i) => (
        <li key={`${e.at}-${i}`} className="relative">
          <span
            aria-hidden
            className="absolute -left-[1.3rem] top-1.5 size-2 rounded-full border border-background bg-primary"
          />
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{e.text}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(e.at)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

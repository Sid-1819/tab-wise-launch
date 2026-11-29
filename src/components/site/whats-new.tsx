"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRightLeft,
  ChevronDown,
  Chrome,
  Ellipsis,
  History,
  Moon,
  PanelRight,
  Plus,
  Target,
  Undo2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useReveal } from "@/hooks/use-reveal";
import { CHROME_WEB_STORE_URL, PRODUCT_VERSION } from "@/lib/constants";
import { CHANGELOG_LEDE, WHATS_NEW_NOTES } from "@/lib/whats-new";
import { cn } from "@/lib/utils";

const GROUP_COLOR = "#3B82F6";
const FOCUS_OPTIONS = [
  { label: "25 min", minutes: 25 },
  { label: "50 min", minutes: 50 },
  { label: "90 min", minutes: 90 },
  { label: "No limit", minutes: 0 },
] as const;

function clock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

type FocusState = { goal: string; left: number | null; blocked: number };
type UndoState = { label: string; prevTabs: DemoTab[]; prevClosed: string[] };

type WindowId = "this" | "other";
type Nest = "Docs" | "Code";

type DemoTab = {
  id: string;
  title: string;
  window: WindowId;
  group: "GitHub" | "Reading" | null;
  nest: Nest | null;
  staleDays: number;
  sleeping: boolean;
  duplicate: boolean;
  lightIcon?: boolean;
};

function createTabs(): DemoTab[] {
  return [
    {
      id: "figma",
      title: "Design review — Figma",
      window: "this",
      group: null,
      nest: null,
      staleDays: 0,
      sleeping: false,
      duplicate: false,
    },
    {
      id: "pr",
      title: "PR #482 · GitHub",
      window: "this",
      group: "GitHub",
      nest: "Code",
      staleDays: 0,
      sleeping: false,
      duplicate: false,
    },
    {
      id: "pr-copy",
      title: "PR #482 · GitHub",
      window: "this",
      group: "GitHub",
      nest: "Code",
      staleDays: 0,
      sleeping: false,
      duplicate: true,
    },
    {
      id: "docs",
      title: "Actions · docs.github.com",
      window: "this",
      group: "GitHub",
      nest: "Docs",
      staleDays: 0,
      sleeping: false,
      duplicate: false,
      lightIcon: true,
    },
    {
      id: "article",
      title: "Long article — unread",
      window: "this",
      group: "Reading",
      nest: null,
      staleDays: 4,
      sleeping: false,
      duplicate: false,
    },
    {
      id: "spec",
      title: "Old spec draft",
      window: "other",
      group: null,
      nest: null,
      staleDays: 6,
      sleeping: false,
      duplicate: false,
    },
    {
      id: "notes",
      title: "Research notes",
      window: "other",
      group: "Reading",
      nest: null,
      staleDays: 2,
      sleeping: false,
      duplicate: false,
    },
  ];
}

function VersionPreview({ onClose }: { onClose: () => void }) {
  const [tabs, setTabs] = useState<DemoTab[]>(createTabs);
  const [closedTitles, setClosedTitles] = useState<string[]>([]);
  const [scope, setScope] = useState<"this" | "all">("this");
  const [threshold, setThreshold] = useState<1 | 3>(1);
  const [activeId, setActiveId] = useState("figma");
  const [collapsed, setCollapsed] = useState<WindowId[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [goal, setGoal] = useState("");
  const [minutes, setMinutes] = useState<number>(25);
  const [focus, setFocus] = useState<FocusState | null>(null);
  const [undo, setUndo] = useState<UndoState | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  const [note, setNote] = useState(
    `Click around. This is the ${PRODUCT_VERSION} panel, running in the page.`,
  );

  const focusRunning = focus !== null && focus.left !== null;
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocus((f) => {
        if (!f || f.left === null) return f;
        if (f.left <= 1) {
          setNote("Focus session finished. New tabs are open again.");
          return null;
        }
        return { ...f, left: f.left - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const visible = tabs.filter((tab) => scope === "all" || tab.window === "this");
  const unused = visible.filter((tab) => tab.staleDays >= threshold && !tab.sleeping);
  const duplicateCount = visible.filter((tab) => tab.duplicate).length;
  const active = tabs.find((tab) => tab.id === activeId) ?? visible[0];
  const windows: WindowId[] = scope === "all" ? ["this", "other"] : ["this"];

  const grouped = windows.map((windowId) => {
    const windowTabs = visible.filter((tab) => tab.window === windowId);
    const groups = ["GitHub", "Reading", null] as const;
    return {
      windowId,
      label: windowId === "this" ? "This window · focused" : "Research window",
      groups: groups
        .map((name) => ({
          name,
          tabs: windowTabs.filter((tab) => tab.group === name),
        }))
        .filter((group) => group.tabs.length > 0),
    };
  });

  /** Close tabs and offer Undo in a toast, like the real panel. */
  function closeTabs(ids: Set<string>, label: string) {
    if (ids.size === 0) return;
    const closing = tabs.filter((tab) => ids.has(tab.id));
    setUndo({ label, prevTabs: tabs, prevClosed: closedTitles });
    setTabs(tabs.filter((tab) => !ids.has(tab.id)));
    setClosedTitles([...closing.map((tab) => tab.title), ...closedTitles]);
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), 6000);
  }

  function undoClose() {
    if (!undo) return;
    setTabs(undo.prevTabs);
    setClosedTitles(undo.prevClosed);
    setUndo(null);
    window.clearTimeout(undoTimer.current);
    setNote("Brought them back.");
  }

  function sleepUnused() {
    const ids = new Set(unused.map((tab) => tab.id));
    if (ids.size === 0) return;
    setTabs((current) =>
      current.map((tab) => (ids.has(tab.id) ? { ...tab, sleeping: true } : tab)),
    );
    setNote(
      `Slept ${ids.size} unused tab${ids.size === 1 ? "" : "s"}. They stay in the list, dimmed.`,
    );
  }

  function closeUnused() {
    const ids = new Set(unused.map((tab) => tab.id));
    closeTabs(ids, `Closed ${ids.size} unused tab${ids.size === 1 ? "" : "s"}`);
  }

  function closeDuplicates() {
    const ids = new Set(visible.filter((tab) => tab.duplicate).map((tab) => tab.id));
    if (ids.size === 0) {
      setNote("No duplicates in this view.");
      return;
    }
    closeTabs(ids, "Closed the extra copy");
  }

  function closeOne(tab: DemoTab) {
    closeTabs(new Set([tab.id]), `Closed “${tab.title}”`);
  }

  function moveTab(tab: DemoTab) {
    const next = tab.window === "this" ? "other" : "this";
    setTabs((current) =>
      current.map((item) => (item.id === tab.id ? { ...item, window: next } : item)),
    );
    setScope("all");
    setNote(`Moved “${tab.title}” to the ${next === "this" ? "focused" : "other"} window.`);
  }

  function newTab() {
    if (focus) {
      setFocus({ ...focus, blocked: focus.blocked + 1 });
      setNote("Blocked. New tabs stay closed until you end focus. Your open tabs are untouched.");
      return;
    }
    const id = `new-${tabs.length}-${Date.now()}`;
    setTabs((current) => [
      ...current,
      {
        id,
        title: "New tab",
        window: "this",
        group: null,
        nest: null,
        staleDays: 0,
        sleeping: false,
        duplicate: false,
      },
    ]);
    setActiveId(id);
    setNote("A new tab opens next to this one.");
  }

  function startFocus() {
    setFocus({ goal: goal.trim(), left: minutes > 0 ? minutes * 60 : null, blocked: 0 });
    setSetupOpen(false);
    setNote(
      minutes > 0
        ? `Focus on. New tabs are blocked for ${minutes} minutes. The countdown shows on the toolbar icon.`
        : "Focus on. New tabs are blocked until you end it.",
    );
  }

  function endFocus() {
    setNote(
      focus && focus.blocked > 0
        ? `Focus ended. ${focus.blocked} new tab${focus.blocked === 1 ? " was" : "s were"} blocked.`
        : "Focus ended. New tabs are open again.",
    );
    setFocus(null);
  }

  function reset() {
    setTabs(createTabs());
    setClosedTitles([]);
    setScope("this");
    setThreshold(1);
    setActiveId("figma");
    setCollapsed([]);
    setMenuOpen(false);
    setSetupOpen(false);
    setGoal("");
    setMinutes(25);
    setFocus(null);
    setUndo(null);
    setNote("Preview reset. Try focus mode, undo, windows and unused tabs again.");
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)]">
      <div className="flex items-center gap-2 border-b border-hairline bg-surface-muted/70 px-4 py-3">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full bg-foreground/15" />
          <span className="size-3 rounded-full bg-foreground/15" />
          <span className="size-3 rounded-full bg-foreground/15" />
        </div>
        <div className="ml-3 flex h-7 min-w-0 flex-1 items-center truncate rounded-md border border-hairline bg-background px-3 text-xs text-muted-foreground">
          {active?.title ?? "No tab selected"}
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      <div className="grid md:h-[34rem] md:grid-cols-[1fr_320px]">
        <div className="relative hidden bg-background p-8 md:block">
          <div className="space-y-3">
            <div className="h-3 w-1/3 rounded bg-foreground/10" />
            <div className="h-3 w-2/3 rounded bg-foreground/10" />
            <div className="h-3 w-1/2 rounded bg-foreground/10" />
          </div>
          <p className="mt-8 max-w-sm font-display text-2xl leading-tight">
            {active?.sleeping ? "This tab is sleeping." : active?.title}
          </p>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground" aria-live="polite">
            {note}
          </p>
          <div className="absolute bottom-4 left-4 text-[10px] uppercase tracking-wider text-muted-foreground/60">
            Your current page — uninterrupted
          </div>
        </div>

        <aside className="relative flex h-full min-h-0 max-h-[34rem] flex-col border-t border-hairline bg-surface-muted/40 p-3 md:max-h-none md:border-l md:border-t-0">
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Tab Wise
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {visible.length} tabs · v{PRODUCT_VERSION}
              </span>
              <button
                type="button"
                aria-label="More actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
                onClick={() => setMenuOpen((v) => !v)}
              >
                <Ellipsis className="size-4" />
              </button>
            </div>
          </div>

          {menuOpen && (
            <div
              role="menu"
              className="mb-2 rounded-md border border-hairline bg-background p-1 text-xs shadow-sm"
            >
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-muted"
                onClick={() => {
                  setMenuOpen(false);
                  if (focus) endFocus();
                  else setSetupOpen(true);
                }}
              >
                <Target className="size-3.5" />
                {focus ? "End focus mode" : "Start focus mode"}
              </button>
            </div>
          )}

          {setupOpen && !focus && (
            <section
              className="mb-2 rounded-lg border border-hairline bg-background p-3"
              aria-label="Focus setup"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <Target className="size-3.5" /> Focus
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                New tabs are blocked until you end focus. Your open tabs stay.
              </p>
              <label className="sr-only" htmlFor="preview-goal">
                Focus goal
              </label>
              <input
                id="preview-goal"
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                placeholder="What are you working on? (optional)"
                className="mt-2 h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
              />
              <div
                className="mt-2 grid grid-cols-4 gap-1"
                role="radiogroup"
                aria-label="Focus length"
              >
                {FOCUS_OPTIONS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    role="radio"
                    aria-checked={minutes === option.minutes}
                    className={cn(
                      "h-7 rounded-md border text-[11px]",
                      minutes === option.minutes
                        ? "border-primary bg-primary/10 font-medium"
                        : "border-hairline text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => setMinutes(option.minutes)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <Button type="button" size="sm" className="h-7 flex-1 text-xs" onClick={startFocus}>
                  Start focus
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => setSetupOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </section>
          )}

          {focus && (
            <section
              className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2"
              aria-label="Focus session"
              aria-live="polite"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-xl tabular-nums">
                    {focus.left === null ? "∞" : clock(focus.left)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {focus.left === null ? "focused" : "left"}
                  </span>
                </div>
                <p className="truncate text-xs">{focus.goal || "Focus mode"}</p>
                <p className="text-[10px] text-muted-foreground">
                  New tabs blocked{focus.blocked > 0 ? ` · ${focus.blocked} stopped` : ""}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 shrink-0 text-xs"
                onClick={endFocus}
              >
                End
              </Button>
            </section>
          )}

          <div
            className="mb-2 grid h-7 grid-cols-2 gap-0.5 rounded-md bg-muted/70 p-0.5"
            role="group"
            aria-label="Window scope"
          >
            {(
              [
                ["this", "This window"],
                ["all", "All windows"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                className={cn(
                  "rounded-[5px] text-[11px]",
                  scope === value
                    ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => {
                  setScope(value);
                  setNote(value === "all" ? "Showing every window." : "Showing this window only.");
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center gap-1">
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-hairline bg-background px-2 text-[11px] hover:bg-muted"
              onClick={newTab}
            >
              <Plus className="size-3" />
              New tab
            </button>
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-hairline bg-background px-2 text-[11px] hover:bg-muted"
              onClick={() =>
                setNote(
                  closedTitles.length === 0
                    ? "Nothing closed yet."
                    : `Recently closed: ${closedTitles.slice(0, 3).join(", ")}${closedTitles.length > 3 ? "…" : ""}`,
                )
              }
            >
              <History className="size-3" />
              Recently closed ({closedTitles.length})
            </button>
          </div>

          {duplicateCount > 0 && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-md border border-hairline bg-background px-2 py-1.5 text-[11px]">
              <span>
                {duplicateCount} duplicate{duplicateCount === 1 ? "" : "s"} of the same page
              </span>
              <button
                type="button"
                className="font-medium underline underline-offset-2"
                onClick={closeDuplicates}
              >
                Close extras
              </button>
            </div>
          )}

          {unused.length > 0 && (
            <div className="mb-2 rounded-md border border-hairline bg-background px-2 py-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span>{unused.length} unused</span>
                <div className="flex items-center gap-1">
                  <label className="sr-only" htmlFor="preview-threshold">
                    Unused for
                  </label>
                  <select
                    id="preview-threshold"
                    className="h-6 rounded border border-input bg-background px-1 text-[11px]"
                    value={threshold}
                    onChange={(event) => setThreshold(Number(event.target.value) as 1 | 3)}
                  >
                    <option value={1}>1 day</option>
                    <option value={3}>3 days</option>
                  </select>
                  <button
                    type="button"
                    className="inline-flex h-6 items-center gap-1 rounded bg-secondary px-1.5 font-medium"
                    onClick={sleepUnused}
                  >
                    <Moon className="size-3" />
                    Sleep
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-6 items-center gap-1 rounded bg-secondary px-1.5 font-medium"
                    onClick={closeUnused}
                  >
                    <X className="size-3" />
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
            {grouped.map((section) => {
              const isCollapsed = collapsed.includes(section.windowId);
              return (
                <div key={section.windowId}>
                  {scope === "all" && (
                    <button
                      type="button"
                      className="mb-1 flex w-full items-center gap-1 px-1 text-left text-[11px] font-medium"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setCollapsed((current) =>
                          current.includes(section.windowId)
                            ? current.filter((id) => id !== section.windowId)
                            : [...current, section.windowId],
                        )
                      }
                    >
                      <ChevronDown
                        className={cn("size-3 transition-transform", isCollapsed && "-rotate-90")}
                      />
                      {section.label}
                    </button>
                  )}
                  {!isCollapsed &&
                    section.groups.map((group) => (
                      <div key={group.name ?? "loose"} className="mb-2">
                        {group.name && (
                          <div className="mb-1 flex items-center gap-2 px-1">
                            <span
                              className="size-2 rounded-full"
                              style={{
                                backgroundColor:
                                  group.name === "GitHub" ? GROUP_COLOR : "var(--color-foreground)",
                              }}
                            />
                            <span className="text-[11px] font-medium">{group.name}</span>
                            <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums text-muted-foreground">
                              {group.tabs.length}
                            </span>
                          </div>
                        )}
                        <TabRows
                          tabs={group.tabs}
                          nested={group.name === "GitHub"}
                          activeId={active?.id}
                          onOpen={(tab) => {
                            setActiveId(tab.id);
                            if (tab.sleeping) {
                              setTabs((current) =>
                                current.map((item) =>
                                  item.id === tab.id
                                    ? { ...item, sleeping: false, staleDays: 0 }
                                    : item,
                                ),
                              );
                              setNote(`Woke “${tab.title}”.`);
                              return;
                            }
                            setNote(`Switched to “${tab.title}”.`);
                          }}
                          onMove={moveTab}
                          onClose={closeOne}
                        />
                      </div>
                    ))}
                </div>
              );
            })}
          </div>

          <p className="mt-2 px-1 text-[11px] text-muted-foreground md:hidden" aria-live="polite">
            {note}
          </p>

          {undo && (
            <div
              role="status"
              className="absolute inset-x-3 bottom-16 z-10 flex items-center justify-between gap-2 rounded-lg border border-hairline bg-foreground px-3 py-2 text-xs text-background shadow-lg"
            >
              <span className="min-w-0 truncate">{undo.label}</span>
              <button
                type="button"
                className="inline-flex shrink-0 items-center gap-1 font-medium underline underline-offset-2"
                onClick={undoClose}
              >
                <Undo2 className="size-3" />
                Undo
              </button>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-3">
            <button
              type="button"
              className="text-[11px] text-muted-foreground underline underline-offset-2"
              onClick={reset}
            >
              Reset preview
            </button>
            <Button asChild size="sm">
              <a href={CHROME_WEB_STORE_URL} target="_blank" rel="noreferrer">
                <Chrome className="size-3.5" />
                Add to Chrome
              </a>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function TabRows({
  tabs,
  nested,
  activeId,
  onOpen,
  onMove,
  onClose,
}: {
  tabs: DemoTab[];
  nested: boolean;
  activeId?: string;
  onOpen: (tab: DemoTab) => void;
  onMove: (tab: DemoTab) => void;
  onClose: (tab: DemoTab) => void;
}) {
  const nests: Array<{ label: string | null; tabs: DemoTab[] }> = nested
    ? (["Docs", "Code"] as const)
        .map((label) => ({ label, tabs: tabs.filter((tab) => tab.nest === label) }))
        .filter((group) => group.tabs.length > 0)
    : [{ label: null, tabs }];

  return (
    <div className="space-y-1">
      {nests.map((group) => (
        <div key={group.label ?? "flat"}>
          {/* A sub-group with a single tab doesn't get its own heading. */}
          {group.label && group.tabs.length > 1 && (
            <div className="px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              {group.label}
            </div>
          )}
          {group.tabs.map((tab) => (
            <div
              key={tab.id}
              className={cn(
                "flex h-8 items-center gap-2 rounded-md px-2 text-xs",
                tab.sleeping && "opacity-50",
                activeId === tab.id ? "bg-background" : "hover:bg-background/70",
              )}
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                onClick={() => onOpen(tab)}
              >
                <span
                  className={cn(
                    "size-3 shrink-0 rounded-sm",
                    tab.lightIcon ? "bg-white ring-1 ring-foreground/30" : "bg-foreground/20",
                  )}
                />
                <span className="truncate">{tab.title}</span>
                {tab.duplicate && (
                  <span className="shrink-0 text-[10px] text-muted-foreground">copy</span>
                )}
                {tab.sleeping && (
                  <span className="shrink-0 text-[10px] text-muted-foreground">Sleeping</span>
                )}
              </button>
              <button
                type="button"
                className="shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`Move ${tab.title} to the other window`}
                title="Move to the other window"
                onClick={() => onMove(tab)}
              >
                <ArrowRightLeft className="size-3" />
              </button>
              <button
                type="button"
                className="shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`Close ${tab.title}`}
                title="Close"
                onClick={() => onClose(tab)}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function WhatsNew() {
  const headRef = useReveal<HTMLDivElement>();
  const previewRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <section
      id="whats-new"
      className="scroll-mt-20 border-y border-hairline/70 bg-surface-muted/30 py-24 md:py-32"
    >
      <div className="container-prose">
        <div ref={headRef} className="reveal max-w-3xl">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            What’s new · Version {PRODUCT_VERSION}
          </div>
          <h2 className="mt-3 font-display text-3xl leading-tight md:text-5xl">
            A calmer panel, and a way to stay on task.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{CHANGELOG_LEDE}</p>
        </div>

        <div className="mt-10 overflow-hidden rounded-xl border border-hairline bg-surface shadow-sm">
          <video
            className="aspect-video w-full"
            src="/tab-wise-2.7-promo.mp4"
            poster="/tab-wise-2.7-poster.png"
            controls
            playsInline
            muted
            loop
            preload="metadata"
            aria-label="A 15-second tour of Tab Wise 2.7: search, groups, undo and focus mode"
          />
        </div>

        <ol className="mt-12 border-t border-hairline">
          {WHATS_NEW_NOTES.map((note) => (
            <li
              key={note.n}
              className="grid gap-1 border-b border-hairline py-5 sm:grid-cols-[3.5rem_16.5rem_1fr] sm:items-baseline sm:gap-8"
            >
              <span className="font-display text-2xl text-muted-foreground/50">{note.n}</span>
              <h3 className="font-display text-xl">{note.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{note.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button
            type="button"
            size="lg"
            aria-expanded={open}
            aria-controls="version-preview"
            onClick={() => setOpen((value) => !value)}
          >
            <PanelRight className="size-4" />
            {open ? "Hide preview" : `Try version ${PRODUCT_VERSION}`}
          </Button>
          <p className="text-sm text-muted-foreground">
            Opens a live side panel in this page. Nothing to install.
          </p>
        </div>

        {open && (
          <div id="version-preview" ref={previewRef} className="scroll-mt-24 mt-10">
            <VersionPreview onClose={() => setOpen(false)} />
          </div>
        )}
      </div>
    </section>
  );
}

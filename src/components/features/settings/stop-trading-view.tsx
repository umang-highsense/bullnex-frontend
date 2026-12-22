"use client";

import { useState } from "react";
import { History, OctagonX, Play, PlayCircle, Power } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SkeletonBlock,
  StatCard,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { STOP_TRADING_SEGMENTS } from "@/lib/mock/settings";
import { cn } from "@/lib/utils";
import { nowStamp } from "./form-fields";

interface LogEntry {
  id: number;
  action: "Stopped" | "Resumed";
  segments: string[];
  at: string;
}

export function StopTradingView() {
  const toast = useToast();
  const [stopped, setStopped] = useState<string[]>(["NCDS"]);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ action: "stop" | "resume"; segments: string[]; all?: boolean } | null>(null);
  const [log, setLog] = useState<LogEntry[]>([{ id: 0, action: "Stopped", segments: ["NCDS"], at: "12 Dec 2026, 09:02 AM" }]);

  const toggleSel = (seg: string, on: boolean) => setSelected((list) => (on ? [...list, seg] : list.filter((s) => s !== seg)));
  const allSelected = selected.length === STOP_TRADING_SEGMENTS.length;

  // Simulated loading, scoped: skeleton tiles on first load; while stopping or
  // resuming, the clicked button spins and the segments card is dimmed.
  const initialLoad = useInitialLoad(600);
  const acting = useSimulatedAction(700);
  const [busy, setBusy] = useState<{ action: "stop" | "resume"; all: boolean } | null>(null);
  const spins = (action: "stop" | "resume", all = false) => acting.pending && busy?.action === action && busy.all === all;

  const apply = (action: "stop" | "resume", segments: string[], all = false) => {
    setBusy({ action, all });
    acting.run(() => {
      setStopped((list) => (action === "stop" ? Array.from(new Set([...list, ...segments])) : list.filter((s) => !segments.includes(s))));
      const entry: LogEntry = { id: Date.now(), action: action === "stop" ? "Stopped" : "Resumed", segments, at: nowStamp() };
      setLog((l) => [entry, ...l].slice(0, 8));
      setSelected([]);
      setBusy(null);
      toast({
        title: action === "stop" ? "Trading stopped" : "Trading resumed",
        description: `${segments.join(", ")} for all users`,
        tone: action === "stop" ? "error" : "success",
      });
    });
  };

  const live = STOP_TRADING_SEGMENTS.length - stopped.length;

  return (
    <>
      <PageHeader
        title="All User Stop Trading"
        description="Stop or resume new orders in a segment for every user at once."
        breadcrumbs={[{ label: "Settings" }, { label: "All User Stop Trading" }]}
        actions={
          <Button
            variant="danger"
            loading={spins("stop", true)}
            disabled={stopped.length === STOP_TRADING_SEGMENTS.length || acting.pending}
            onClick={() => setConfirm({ action: "stop", segments: STOP_TRADING_SEGMENTS.filter((s) => !stopped.includes(s)), all: true })}
          >
            {!spins("stop", true) && <Power />}
            Stop all segments
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Segments live" value={live} icon={<PlayCircle />} tone="success" loading={initialLoad || acting.pending} />
        <StatCard label="Segments stopped" value={stopped.length} icon={<OctagonX />} tone="danger" loading={initialLoad || acting.pending} />
        <StatCard label="Selected" value={selected.length} icon={<Power />} tone="info" hint="choose segments below" loading={initialLoad} />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8" loading={acting.pending} loadingLabel={busy?.action === "resume" ? "Resuming trading..." : "Stopping trading..."}>
          <CardHeader
            title="Segments"
            description="Select one or more segments, then stop or resume trading."
            actions={
              <Checkbox
                label="Select all"
                checked={allSelected}
                onCheckedChange={(c) => setSelected(c ? [...STOP_TRADING_SEGMENTS] : [])}
              />
            }
          />
          <CardBody>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {initialLoad && STOP_TRADING_SEGMENTS.map((seg) => (
                <div key={seg} role="status" aria-label="Loading segment" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
                  <div className="flex h-6 items-center justify-between gap-2">
                    <SkeletonBlock className="h-4 w-16" />
                    <SkeletonBlock className="size-4 rounded" />
                  </div>
                  <SkeletonBlock className="h-[22px] w-16 rounded-full" />
                </div>
              ))}
              {!initialLoad && STOP_TRADING_SEGMENTS.map((seg) => {
                const isStopped = stopped.includes(seg);
                const isSel = selected.includes(seg);
                return (
                  <div
                    key={seg}
                    onClick={() => toggleSel(seg, !isSel)}
                    className={cn(
                      "flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5",
                      isSel ? "border-primary bg-primary-soft/50 shadow-card" : "border-line bg-surface hover:border-line-strong",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold text-fg">{seg}</span>
                      <span onClick={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Select ${seg}`} checked={isSel} onCheckedChange={(c) => toggleSel(seg, c)} />
                      </span>
                    </div>
                    <Badge tone={isStopped ? "danger" : "success"} dot className="self-start">
                      {isStopped ? "Stopped" : "Live"}
                    </Badge>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" disabled={!selected.length} onClick={() => setSelected([])}>
                Clear
              </Button>
              <Button
                variant="success"
                loading={spins("resume")}
                disabled={!selected.some((s) => stopped.includes(s)) || acting.pending}
                onClick={() => setConfirm({ action: "resume", segments: selected.filter((s) => stopped.includes(s)) })}
              >
                {!spins("resume") && <Play />}
                Resume trading
              </Button>
              <Button
                variant="danger"
                loading={spins("stop")}
                disabled={!selected.some((s) => !stopped.includes(s)) || acting.pending}
                onClick={() => setConfirm({ action: "stop", segments: selected.filter((s) => !stopped.includes(s)) })}
              >
                {!spins("stop") && <OctagonX />}
                Stop trading
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader title="Recent actions" icon={<History />} />
          <CardBody className="p-0">
            {log.length === 0 ? (
              <EmptyState title="No actions yet" />
            ) : (
              <ul className="divide-y divide-line">
                {log.map((e) => (
                  <li key={e.id} className="flex animate-rise-in items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg">{e.segments.join(", ")}</p>
                      <p className="text-xs text-muted">{e.at}</p>
                    </div>
                    <Badge tone={e.action === "Stopped" ? "danger" : "success"}>{e.action}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      {confirm && (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          tone={confirm.action === "stop" ? "danger" : "primary"}
          title={confirm.action === "stop" ? "Stop trading for all users?" : "Resume trading?"}
          confirmLabel={confirm.action === "stop" ? "Stop trading" : "Resume"}
          description={
            <>
              {confirm.action === "stop"
                ? "No user will be able to place new orders in "
                : "All users can place orders again in "}
              <span className="font-medium text-fg">{confirm.segments.join(", ")}</span>.
            </>
          }
          onConfirm={() => apply(confirm.action, confirm.segments, !!confirm.all)}
        />
      )}
    </>
  );
}

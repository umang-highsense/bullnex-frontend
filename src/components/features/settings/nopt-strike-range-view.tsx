"use client";

import { useState } from "react";
import { ChevronRight, Percent, RotateCw, Save } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  Input,
  KeyValue,
  PageHeader,
  Select,
  enterToNextField,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { SCRIPTS } from "@/lib/mock/common";
import { RESTART_JOBS } from "@/lib/mock/settings";
import { cn, formatAmount } from "@/lib/utils";
import { nowStamp } from "./form-fields";

const UNDERLYINGS = SCRIPTS.filter((s) => s.segment === "NSE").map((s) => ({ value: s.symbol, label: s.symbol }));
const STEP: Record<string, number> = { NIFTY: 50, BANKNIFTY: 100 };

export function NoptStrikeRangeView() {
  const toast = useToast();
  const [saved, setSaved] = useState({ value: 10, at: "10 Dec 2026, 06:30 PM" });
  const [strike, setStrike] = useState("10");
  const [error, setError] = useState("");
  const [underlying, setUnderlying] = useState("NIFTY");
  const [restartOpen, setRestartOpen] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<Record<string, string>>({});

  // Simulated loading, scoped: preview card on first load and while saving,
  // Save button while saving, the clicked job's Run button while it runs.
  const initialLoad = useInitialLoad(600);
  const saving = useSimulatedAction(550);
  const jobRun = useSimulatedAction(1200);

  const pct = Number(strike);
  const valid = strike.trim() !== "" && !Number.isNaN(pct) && pct > 0 && pct <= 100;
  const script = SCRIPTS.find((s) => s.symbol === underlying) ?? SCRIPTS[0];
  const step = STEP[underlying] ?? 10;
  const effective = valid ? pct : saved.value;
  const low = Math.ceil((script.ltp * (1 - effective / 100)) / step) * step;
  const high = Math.floor((script.ltp * (1 + effective / 100)) / step) * step;
  const strikes = Math.max(0, Math.floor((high - low) / step) + 1);

  const save = () => {
    if (!valid) {
      setError("Enter a percentage between 0 and 100");
      toast({ title: "Invalid strike %", tone: "error" });
      return;
    }
    setError("");
    if (saving.pending) return;
    const value = pct;
    saving.run(() => {
      setSaved({ value, at: nowStamp() });
      toast({ title: "NOPT strike range saved", description: `±${value}% around the underlying price` });
    });
  };

  const run = (key: string, label: string) => {
    if (jobRun.pending) return;
    setRunning(key);
    jobRun.run(() => {
      setRunning(null);
      setLastRun((m) => ({ ...m, [key]: nowStamp() }));
      toast({ title: `${label} done`, description: "The job finished successfully" });
    });
  };

  return (
    <>
      <PageHeader
        title="Set NOPT Strike Range"
        description="Only option strikes within this % of the underlying price are listed for NOPT trading."
        breadcrumbs={[{ label: "Settings" }, { label: "Set NOPT Strike Range" }]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Strike range" description={`Current: ±${saved.value}% · updated ${saved.at}`} icon={<Percent />} />
          <CardBody>
            <form
              id="nopt-form"
              onKeyDown={enterToNextField}
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
              className="space-y-4"
            >
              <Field label="NOPT Strike %" htmlFor="nopt-strike" required error={error} hint="e.g. 10 lists strikes from -10% to +10%">
                <Input
                  id="nopt-strike"
                  data-autofocus
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  placeholder="Enter NOPT strike %"
                  value={strike}
                  invalid={!!error}
                  onWheel={(e) => e.currentTarget.blur()}
                  rightSlot={<span className="text-sm text-muted">%</span>}
                  onChange={(e) => {
                    setStrike(e.target.value);
                    if (error) setError("");
                  }}
                />
              </Field>
              <Field label="Preview underlying">
                <Select options={UNDERLYINGS} value={underlying} onChange={setUnderlying} />
              </Field>
            </form>
          </CardBody>
          <CardFooter>
            <Button variant="outline" onClick={() => setStrike(String(saved.value))} disabled={saving.pending}>
              Reset
            </Button>
            <Button type="submit" form="nopt-form" loading={saving.pending}>
              {!saving.pending && <Save />}
              Save
            </Button>
          </CardFooter>
        </Card>

        <Card loading={initialLoad || saving.pending} loadingLabel={initialLoad ? "Loading range..." : "Saving..."}>
          <CardHeader
            title="Range preview"
            description={`${underlying} LTP ${formatAmount(script.ltp)}`}
            actions={<Badge tone={valid ? "primary" : "warning"}>±{effective}%</Badge>}
          />
          <CardBody className="space-y-5">
            <div>
              <div className="relative h-3 rounded-full bg-subtle">
                <div
                  className="absolute inset-y-0 rounded-full bg-primary/30 transition-all duration-300"
                  style={{ left: `${50 - Math.min(effective, 50)}%`, right: `${50 - Math.min(effective, 50)}%` }}
                />
                <div className="absolute inset-y-[-3px] left-1/2 w-0.5 -translate-x-1/2 rounded bg-primary" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted tabular-nums">
                <span>{formatAmount(low)}</span>
                <span className="font-medium text-fg">ATM</span>
                <span>{formatAmount(high)}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <KeyValue label="Lowest strike" value={<span className="tabular-nums">{formatAmount(low)}</span>} />
              <KeyValue label="Highest strike" value={<span className="tabular-nums">{formatAmount(high)}</span>} />
              <KeyValue label="Strikes listed" value={<span className="tabular-nums">{strikes} × CE/PE</span>} />
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <button
          type="button"
          onClick={() => setRestartOpen((o) => !o)}
          aria-expanded={restartOpen}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
        >
          <span>
            <span className="block text-base font-semibold text-fg">Restart Rate</span>
            <span className="block text-sm text-muted">Restart rate feeds and load new contracts.</span>
          </span>
          <ChevronRight className={cn("size-5 text-muted transition-transform duration-200", restartOpen && "rotate-90")} />
        </button>
        <div className="reveal" data-open={restartOpen}>
          <div>
            <div className="grid grid-cols-1 gap-4 border-t border-line p-5 sm:grid-cols-2 xl:grid-cols-4">
              {RESTART_JOBS.map((job) => (
                <div key={job.key} className="flex flex-col gap-3 rounded-xl border border-line bg-subtle/40 p-4">
                  <div>
                    <p className="text-sm font-semibold text-fg">{job.label}</p>
                    <p className="text-xs text-muted">{job.description}</p>
                  </div>
                  <p className="text-xs text-faint">{lastRun[job.key] ? `Last run ${lastRun[job.key]}` : "Not run this session"}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-auto"
                    loading={running === job.key}
                    disabled={!!running && running !== job.key}
                    onClick={() => run(job.key, job.label)}
                  >
                    {running !== job.key && <RotateCw />}
                    {running === job.key ? "Running..." : "Run"}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}

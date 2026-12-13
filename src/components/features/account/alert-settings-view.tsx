"use client";

import { useState } from "react";
import { BellRing, Eraser, Play, RotateCcw, Save, Timer, Volume2 } from "lucide-react";
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, PageHeader, Switch, Tooltip, useSimulatedAction } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { cn } from "@/lib/utils";

type AlertKey = "tradeSound" | "autoSquareOffAlert" | "autoSquareOffAlertSound" | "tradeClearAlert";
type AlertSettings = Record<AlertKey, boolean>;

const DEFAULTS: AlertSettings = {
  tradeSound: false,
  autoSquareOffAlert: true,
  autoSquareOffAlertSound: false,
  tradeClearAlert: false,
};

const ITEMS: { key: AlertKey; label: string; description: string; icon: React.ReactNode; sound?: boolean; dependsOn?: AlertKey }[] = [
  { key: "tradeSound", label: "Trade sound", description: "Play a sound whenever a trade is executed.", icon: <Volume2 />, sound: true },
  { key: "autoSquareOffAlert", label: "Auto square-off alert", description: "Show an alert when positions are auto squared off.", icon: <Timer /> },
  {
    key: "autoSquareOffAlertSound",
    label: "Auto square-off alert sound",
    description: "Also play a sound with the auto square-off alert.",
    icon: <BellRing />,
    sound: true,
    dependsOn: "autoSquareOffAlert",
  },
  { key: "tradeClearAlert", label: "Trade clear alert", description: "Notify when trades are cleared from the book.", icon: <Eraser /> },
];

function beep(freq: number) {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => void ctx.close();
  } catch {
    /* audio not available */
  }
}

export function AlertSettingsView() {
  const toast = useToast();
  const [saved, setSaved] = useState<AlertSettings>(DEFAULTS);
  const [settings, setSettings] = useState<AlertSettings>(DEFAULTS);
  const dirty = (Object.keys(settings) as AlertKey[]).some((k) => settings[k] !== saved[k]);
  const enabled = (Object.keys(settings) as AlertKey[]).filter((k) => settings[k]).length;
  // Save spinner on the Save button only; settings commit when it ends.
  const saving = useSimulatedAction(550);

  return (
    <>
      <PageHeader
        title="Alert Setting"
        description="Choose which trading alerts and sounds you receive."
        breadcrumbs={[{ label: "Settings" }, { label: "Alert Setting" }]}
      />

      <Card className="max-w-3xl">
        <CardHeader
          icon={<BellRing />}
          title="Alerts & sounds"
          description="These apply to this browser."
          actions={<Badge tone={enabled ? "primary" : "neutral"}>{enabled} of {ITEMS.length} on</Badge>}
        />
        <CardBody className="divide-y divide-line py-0">
          {ITEMS.map((it) => {
            const blocked = it.dependsOn ? !settings[it.dependsOn] : false;
            return (
              <div key={it.key} className={cn("flex items-center gap-4 py-4 transition-opacity", blocked && "opacity-60")}>
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors [&_svg]:size-5",
                    settings[it.key] && !blocked ? "bg-primary-soft text-primary" : "bg-subtle text-muted",
                  )}
                >
                  {it.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{it.label}</p>
                  <p className="text-xs text-muted">{blocked ? "Turn on Auto square-off alert first." : it.description}</p>
                </div>
                {it.sound && (
                  <Tooltip content="Preview sound">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Preview ${it.label}`}
                      onClick={() => {
                        beep(it.key === "tradeSound" ? 880 : 520);
                        toast({ title: "Playing preview", description: it.label, tone: "info" });
                      }}
                    >
                      <Play />
                    </Button>
                  </Tooltip>
                )}
                <Switch
                  checked={settings[it.key] && !blocked}
                  disabled={blocked}
                  onCheckedChange={(c) => setSettings((s) => ({ ...s, [it.key]: c }))}
                />
              </div>
            );
          })}
        </CardBody>
        <CardFooter className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted">{saving.pending ? "Saving..." : dirty ? "You have unsaved changes" : "All changes saved"}</span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={saving.pending}
              onClick={() => {
                setSettings(DEFAULTS);
                toast({ title: "Defaults restored", description: "Save to keep them", tone: "info" });
              }}
            >
              <RotateCcw />
              Defaults
            </Button>
            <Button
              disabled={!dirty && !saving.pending}
              loading={saving.pending}
              onClick={() => {
                const next = settings;
                saving.run(() => {
                  setSaved(next);
                  toast({ title: "Alert settings saved" });
                });
              }}
            >
              {!saving.pending && <Save />}
              Save
            </Button>
          </div>
        </CardFooter>
      </Card>
    </>
  );
}

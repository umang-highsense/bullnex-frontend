"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, RefreshCw, RotateCcw, Save } from "lucide-react";
import { Button, Card, CardBody, CardFooter, CardHeader, EmptyState, FloatingField, PageHeader, SkeletonBlock } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { PasswordInput } from "@/components/features/account/form-bits";
import { ApiError } from "@/lib/api/client";
import { getAdminSettings, updateAdminSettings } from "@/lib/api/admin-settings";

type Load = { state: "loading" } | { state: "ready" } | { state: "error"; status: number; message: string };

/** System settings, stored in admin_settings. For now one: the default password user accounts get. */
export function SettingsView() {
  const toast = useToast();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [saved, setSaved] = useState("");
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  // The page starts in "loading"; Retry sets it again before calling this.
  const fetchSettings = useCallback((signal?: AbortSignal) => {
    getAdminSettings(signal)
      .then(({ data }) => {
        setSaved(data.default_password);
        setValue(data.default_password);
        setLoad({ state: "ready" });
      })
      .catch((err) => {
        if (signal?.aborted) return;
        setLoad({ state: "error", status: err instanceof ApiError ? err.status : 0, message: err instanceof ApiError ? err.message : "Couldn't load settings" });
      });
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchSettings(ctrl.signal);
    return () => ctrl.abort();
  }, [fetchSettings]);

  const trimmed = value.trim();
  const error = !trimmed ? "Enter a default password" : trimmed.length < 6 ? "Use at least 6 characters" : trimmed.length > 50 ? "Use at most 50 characters" : undefined;
  const dirty = trimmed !== saved;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (error || !dirty || saving) return;
    setSaving(true);
    try {
      const { data, message } = await updateAdminSettings({ default_password: trimmed });
      setSaved(data.default_password);
      setValue(data.default_password);
      setSubmitted(false);
      toast({ title: message, description: "Default password updated" });
    } catch (err) {
      toast({ title: "Couldn't save", description: err instanceof ApiError ? err.message : "Please try again.", tone: "danger" });
    } finally {
      setSaving(false);
    }
  };

  if (load.state === "error" && load.status === 403) {
    return (
      <>
        <PageHeader title="Settings" breadcrumbs={[{ label: "Settings" }]} />
        <Card>
          <EmptyState title="No permission" description="Only the Super Admin can change system settings." />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Settings" description="System-wide defaults." breadcrumbs={[{ label: "Settings" }]} />

      <form onSubmit={submit} className="max-w-xl animate-rise-in">
        <Card>
          <CardHeader icon={<KeyRound />} title="User defaults" description="Applied to user accounts." />
          <CardBody>
            {load.state === "loading" ? (
              <div className="space-y-2" role="status" aria-label="Loading settings">
                <SkeletonBlock className="h-10 w-full" />
                <SkeletonBlock className="h-3 w-2/3" />
              </div>
            ) : load.state === "error" ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft/40 px-3 py-2.5 text-sm text-danger">
                <span>{load.message}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setLoad({ state: "loading" });
                    fetchSettings();
                  }}
                >
                  <RefreshCw />
                  Retry
                </Button>
              </div>
            ) : (
              <FloatingField
                label="Default Password"
                required
                error={submitted ? error : undefined}
                hint="Used when an account is created without a password and when a password is reset."
                className="animate-rise-in"
              >
                <PasswordInput autoComplete="new-password" placeholder="Bull@123" maxLength={50} value={value} onChange={(e) => setValue(e.target.value)} invalid={submitted && !!error} />
              </FloatingField>
            )}
          </CardBody>
          <CardFooter className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={!dirty || saving || load.state !== "ready"}
              onClick={() => {
                setValue(saved);
                setSubmitted(false);
              }}
            >
              <RotateCcw />
              Discard
            </Button>
            <Button type="submit" loading={saving} disabled={!dirty || load.state !== "ready"}>
              {!saving && <Save />}
              Update
            </Button>
          </CardFooter>
        </Card>
      </form>
    </>
  );
}

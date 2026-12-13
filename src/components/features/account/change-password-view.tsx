"use client";

import { useState } from "react";
import { Check, KeyRound, Link2, Monitor, Plus, Smartphone, Unlink, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SegmentedControl,
  SkeletonBlock,
  Tooltip,
  enterToNextField,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/features/users/account-list-view";
import { linkedAccounts as initialLinked, type LinkedAccount } from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { PasswordInput } from "./form-bits";

const RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "Upper & lower case letters", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "At least one number", test: (p: string) => /\d/.test(p) },
  { label: "At least one symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
const LEVELS = [
  { label: "Too weak", tone: "bg-danger", text: "text-danger" },
  { label: "Weak", tone: "bg-danger", text: "text-danger" },
  { label: "Fair", tone: "bg-warning", text: "text-warning" },
  { label: "Good", tone: "bg-info", text: "text-info" },
  { label: "Strong", tone: "bg-success", text: "text-success" },
];

const empty = { current: "", next: "", confirm: "" };

export function ChangePasswordView() {
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  // Submit spinner lives on the Update button only; the change commits when it ends.
  const saveAction = useSimulatedAction(700);
  const saving = saveAction.pending;

  const score = form.next ? RULES.filter((r) => r.test(form.next)).length : 0;
  const level = LEVELS[score];
  const errors = {
    current: !form.current ? "Enter your current password" : undefined,
    next: !form.next
      ? "Enter a new password"
      : score < 3
        ? "Password is too weak – meet at least 3 rules"
        : form.next === form.current
          ? "New password must be different from the current one"
          : undefined,
    confirm: !form.confirm ? "Confirm your new password" : form.confirm !== form.next ? "Passwords do not match" : undefined,
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : undefined);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.current || errors.next || errors.confirm) {
      toast({ title: "Please fix the highlighted fields", tone: "error" });
      return;
    }
    if (saving) return;
    saveAction.run(() => {
      setForm(empty);
      setSubmitted(false);
      toast({ title: "Password changed", description: "Use your new password next time you sign in" });
    });
  };

  return (
    <>
      <PageHeader
        title="Change Password"
        description="Update your sign-in password and manage linked accounts."
        breadcrumbs={[{ label: "Settings" }, { label: "Change Password" }]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader icon={<KeyRound />} title="Change password" description="Choose a strong password you don't use elsewhere." />
          <form onSubmit={submit} onKeyDown={enterToNextField} noValidate>
            <CardBody className="space-y-4">
              <Field label="Current password" required error={show("current")}>
                <PasswordInput
                  data-autofocus
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  value={form.current}
                  onChange={(e) => setForm({ ...form, current: e.target.value })}
                  invalid={!!show("current")}
                />
              </Field>
              <Field label="New password" required error={show("next")}>
                <PasswordInput
                  placeholder="New password"
                  autoComplete="new-password"
                  value={form.next}
                  onChange={(e) => setForm({ ...form, next: e.target.value })}
                  invalid={!!show("next")}
                />
              </Field>

              <div aria-live="polite">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i <= score ? level.tone : "bg-subtle")} />
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-muted">Password strength</span>
                  <span className={cn("font-medium", form.next ? level.text : "text-faint")}>{form.next ? level.label : "—"}</span>
                </div>
                <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {RULES.map((r) => {
                    const ok = r.test(form.next);
                    return (
                      <li key={r.label} className={cn("flex items-center gap-2 text-xs transition-colors", ok ? "text-success" : "text-muted")}>
                        <span className={cn("flex size-4 items-center justify-center rounded-full", ok ? "bg-success-soft" : "bg-subtle")}>
                          {ok ? <Check className="size-3" /> : <X className="size-3" />}
                        </span>
                        {r.label}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <Field label="Confirm new password" required error={show("confirm")}>
                <PasswordInput
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  invalid={!!show("confirm")}
                />
              </Field>
            </CardBody>
            <CardFooter className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={saving}
                onClick={() => {
                  setForm(empty);
                  setSubmitted(false);
                  toast({ title: "Form cleared", tone: "info" });
                }}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Update password
              </Button>
            </CardFooter>
          </form>
        </Card>

        <LinkedAccounts />
      </div>
    </>
  );
}

function LinkedAccounts() {
  const toast = useToast();
  const [list, setList] = useState<LinkedAccount[]>(initialLinked);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: "", password: "", platform: "web" as LinkedAccount["platform"] });
  const [submitted, setSubmitted] = useState(false);
  const [unlink, setUnlink] = useState<LinkedAccount | null>(null);

  // Simulated loading, scoped to this card: skeleton rows on first load, Link
  // button in the modal while linking, card overlay while unlinking.
  const initialLoad = useInitialLoad(600);
  const linking = useSimulatedAction(600);
  const unlinking = useSimulatedAction(500);

  const errors = {
    code: !form.code.trim()
      ? "Account code is required"
      : list.some((a) => a.code.toLowerCase() === form.code.trim().toLowerCase())
        ? "This account is already linked"
        : undefined,
    password: !form.password ? "Password is required" : undefined,
  };

  const openModal = () => {
    setForm({ code: "", password: "", platform: "web" });
    setSubmitted(false);
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.code || errors.password || linking.pending) return;
    const code = form.code.trim().toUpperCase();
    const platform = form.platform;
    linking.run(() => {
      setList((l) => [...l, { id: `la-${Date.now().toString(36)}`, code, name: `Account ${code}`, platform, linkedOn: "12 Dec 2026" }]);
      setOpen(false);
      toast({ title: "Account linked", description: `${code} can now be switched to without signing in again` });
    });
  };

  return (
    <Card loading={unlinking.pending} loadingLabel="Unlinking...">
      <CardHeader
        icon={<Link2 />}
        title="Linked accounts"
        description="Switch between your accounts without signing out."
        actions={
          <Button size="sm" onClick={openModal}>
            <Plus />
            Link account
          </Button>
        }
      />
      {initialLoad ? (
        <ul className="divide-y divide-line" role="status" aria-label="Loading linked accounts">
          {Array.from({ length: Math.max(1, list.length) }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 px-5 py-3.5">
              <SkeletonBlock className="size-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <SkeletonBlock className="h-3.5 w-1/3" />
                <SkeletonBlock className="h-3 w-1/2" />
              </div>
              <SkeletonBlock className="h-5 w-14 rounded-full" />
            </li>
          ))}
        </ul>
      ) : list.length === 0 ? (
        <EmptyState icon={<Link2 />} title="No linked accounts" description="Link another account code to switch quickly." />
      ) : (
        <ul className="divide-y divide-line">
          {list.map((a) => (
            <li key={a.id} className="animate-rise-in flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={a.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-fg">{a.name}</p>
                  <p className="text-xs text-muted">
                    {a.code} · linked {a.linkedOn}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={a.platform === "web" ? "info" : "primary"} className="[&_svg]:size-3">
                  {a.platform === "web" ? <Monitor /> : <Smartphone />}
                  {a.platform === "web" ? "Web" : "Mobile"}
                </Badge>
                <Tooltip content="Unlink account">
                  <Button variant="ghost" size="icon-sm" aria-label={`Unlink ${a.code}`} onClick={() => setUnlink(a)} className="hover:bg-danger-soft hover:text-danger">
                    <Unlink />
                  </Button>
                </Tooltip>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Link Account"
        description="Enter the code and password of the account you want to link."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={linking.pending}>
              Cancel
            </Button>
            <Button type="submit" form="link-account-form" loading={linking.pending}>
              {!linking.pending && <Link2 />}
              Link Account
            </Button>
          </>
        }
      >
        <form id="link-account-form" onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Account code" required error={submitted ? errors.code : undefined}>
            <Input
              data-autofocus
              placeholder="Enter account code"
              autoComplete="username"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              invalid={submitted && !!errors.code}
            />
          </Field>
          <Field label="Password" required error={submitted ? errors.password : undefined}>
            <PasswordInput
              placeholder="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              invalid={submitted && !!errors.password}
            />
          </Field>
          <Field label="Platform">
            <SegmentedControl
              options={[
                { value: "web", label: "Web" },
                { value: "mobile", label: "Mobile" },
              ]}
              value={form.platform}
              onChange={(v) => setForm({ ...form, platform: v as LinkedAccount["platform"] })}
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!unlink}
        onClose={() => setUnlink(null)}
        title="Unlink account?"
        description={
          <>
            <span className="font-medium text-fg">{unlink?.code}</span> will no longer be available for quick switching.
          </>
        }
        confirmLabel="Unlink"
        onConfirm={() => {
          if (!unlink) return;
          const target = unlink;
          unlinking.run(() => {
            setList((l) => l.filter((x) => x.id !== target.id));
            toast({ title: "Account unlinked", description: target.code });
          });
        }}
      />
    </Card>
  );
}

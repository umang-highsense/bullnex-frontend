"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LogIn, ShieldCheck, TrendingDown, TrendingUp, User } from "lucide-react";
import { Button, Checkbox, Field, Input, TradingChart, enterToNextField } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SCRIPTS } from "@/lib/mock/common";
import { cn, formatAmount, formatPercent } from "@/lib/utils";
import { PasswordInput } from "./form-bits";

const quotes = ["NIFTY", "BANKNIFTY", "GOLD", "CRUDEOIL"].map((s) => SCRIPTS.find((x) => x.symbol === s)!).filter(Boolean);
const nifty = SCRIPTS.find((s) => s.symbol === "NIFTY")!;

export function LoginView() {
  const router = useRouter();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const errors = {
    code: !code.trim() ? "Enter your account code" : undefined,
    password: !password ? "Enter your password" : undefined,
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.code || errors.password) return;
    setLoading(true);
    window.setTimeout(() => {
      toast({ title: "Welcome back", description: `Signed in as ${code.trim().toUpperCase()}${remember ? " · remembered on this device" : ""}` });
      router.push("/");
    }, 700);
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Form side */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-rise-in">
            <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Sign in</h1>
            <p className="mt-2 text-sm text-muted">Welcome back. Enter your account code and password to continue.</p>

            <form onSubmit={submit} onKeyDown={enterToNextField} noValidate className="mt-8 space-y-5">
              <Field label="Account Code" required error={submitted ? errors.code : undefined}>
                <Input
                  data-autofocus
                  autoFocus
                  leftIcon={<User />}
                  placeholder="Account code"
                  autoComplete="username"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  invalid={submitted && !!errors.code}
                  className="h-11 uppercase"
                />
              </Field>
              <Field label="Password" required error={submitted ? errors.password : undefined}>
                <PasswordInput
                  placeholder="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  invalid={submitted && !!errors.password}
                  className="h-11"
                />
              </Field>
              <div className="flex items-center justify-between gap-3">
                <Checkbox label="Remember me" checked={remember} onCheckedChange={setRemember} />
                <button
                  type="button"
                  onClick={() => toast({ title: "Contact your master", description: "Your upline can reset your password", tone: "info" })}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <Button type="submit" size="lg" className="w-full" loading={loading}>
                {!loading && <LogIn />}
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <p className="mt-6 flex gap-2 rounded-lg bg-subtle p-3 text-xs text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-faint" />
              No real money involved. This is a virtual trading application for exchanging views on markets, for training
              purposes only. Terms &amp; Conditions apply.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-faint">© 2026 Bullnex. All rights reserved.</p>
      </div>

      {/* Market side */}
      <div className="relative hidden overflow-hidden border-l border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary-soft blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-success-soft blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success">
            <span className="size-1.5 animate-pulse rounded-full bg-current" />
            Markets open
          </span>
          <h2 className="mt-5 max-w-md text-3xl font-semibold tracking-tight text-fg xl:text-4xl">
            Every client, position and margin in one place.
          </h2>
          <p className="mt-3 max-w-md text-muted">Real-time risk controls across NSE, MCX, options, forex and global markets.</p>
        </div>

        <div className="relative mt-8 rounded-2xl border border-line bg-canvas/60 p-5 shadow-pop backdrop-blur">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <p className="text-xs text-muted">NIFTY 50</p>
              <p className="text-2xl font-semibold text-fg tabular-nums">{formatAmount(nifty.ltp)}</p>
            </div>
            <span className={cn("flex items-center gap-1 text-sm font-medium", nifty.change >= 0 ? "text-success" : "text-danger")}>
              {nifty.change >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
              {formatPercent(nifty.change)}
            </span>
          </div>
          <TradingChart symbol="NIFTY" lastPrice={nifty.ltp} minimal height={220} defaultType="area" />
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {quotes.map((q) => (
            <div key={q.symbol} className="rounded-xl border border-line bg-canvas/60 p-3 backdrop-blur">
              <p className="text-xs font-medium text-muted">{q.symbol}</p>
              <p className="mt-1 font-semibold text-fg tabular-nums">{formatAmount(q.ltp)}</p>
              <p className={cn("text-xs font-medium tabular-nums", q.change >= 0 ? "text-success" : "text-danger")}>{formatPercent(q.change)}</p>
            </div>
          ))}
        </div>

        <div className="relative mt-6 flex items-center gap-6 text-sm text-muted">
          <span>
            <span className="font-semibold text-fg">8</span> segments
          </span>
          <span>
            <span className="font-semibold text-fg">24×5</span> forex
          </span>
          <span className="flex items-center gap-1">
            Built for brokers <ArrowRight className="size-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}

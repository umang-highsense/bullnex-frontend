"use client";

import { useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, IndianRupee, Users, Wallet } from "lucide-react";
import {
  TradingChart,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  Field,
  Input,
  KeyValue,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  StatusBadge,
  TabPanel,
  Tabs,
  type Column,
  RefreshButton,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { OrderTicketModal, type Side } from "@/components/features/trading/order-ticket-modal";
import { SCRIPTS, type Script } from "@/lib/mock/common";
import {
  autoSquareOff,
  balanceSummary,
  latestTrades,
  m2mAlerts,
  pendingOrders,
  rejectionLogs,
  systemAlerts,
} from "@/lib/mock/dashboard";
import { cn, formatAmount, formatCurrency, formatDateTime, formatPercent, pnlClass } from "@/lib/utils";

const watchSymbols = ["NIFTY", "GOLD", "XAUUSD"];

export function DashboardView() {
  const statsLoading = useInitialLoad(700);
  const [ticket, setTicket] = useState<{ script: Script; side: Side } | null>(null);
  const openTicket = (script: Script, side: Side) => setTicket({ script, side });

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Today's trading activity across all clients."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={statsLoading} label="Active Clients" value="248" icon={<Users />} change={{ value: "+12", tone: "success" }} hint="this week" />
        <StatCard loading={statsLoading} label="Open Positions" value="1,042" icon={<Activity />} tone="info" change={{ value: "+4.2%", tone: "success" }} hint="vs yesterday" />
        <StatCard loading={statsLoading} label="Today's M2M" value={formatCurrency(184250)} icon={<IndianRupee />} tone="success" change={{ value: "+2.1%", tone: "success" }} hint="all segments" />
        <StatCard loading={statsLoading} label="Total Margin Used" value={formatCurrency(balanceSummary.totalMargin)} icon={<Wallet />} tone="warning" change={{ value: "-1.4%", tone: "danger" }} hint="vs yesterday" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <QuoteTiles onTrade={openTicket} />
          <MarketChart />
        </div>
        <div className="space-y-6 xl:col-span-4">
          <BalanceCard />
          <QuickOrder onTrade={openTicket} />
        </div>
      </div>

      <ActivityTabs />

      <OrderTicketModal
        open={!!ticket}
        onClose={() => setTicket(null)}
        script={ticket?.script ?? null}
        side={ticket?.side}
      />
    </>
  );
}

function QuoteTiles({ onTrade }: { onTrade: (s: Script, side: Side) => void }) {
  const loading = useInitialLoad(650);
  const scripts = SCRIPTS.filter((s) => watchSymbols.includes(s.symbol));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {scripts.map((s) => {
        const up = s.change >= 0;
        return (
          <Card key={s.symbol} interactive loading={loading} loadingLabel="Loading quote...">
            <div className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-fg">{s.symbol}</p>
                <p className="text-xs text-muted">
                  {s.segment} · {s.expiry}
                </p>
              </div>
              <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", pnlClass(s.change))}>
                {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {formatPercent(s.change)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted">Bid</p>
                <p className="font-semibold tabular-nums text-danger">{formatAmount(s.ltp * 0.9998)}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wide text-muted">Ask</p>
                <p className="font-semibold tabular-nums text-success">{formatAmount(s.ltp * 1.0002)}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button size="sm" variant="danger" onClick={() => onTrade(s, "SELL")}>
                Sell
              </Button>
              <Button size="sm" variant="success" onClick={() => onTrade(s, "BUY")}>
                Buy
              </Button>
            </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function MarketChart() {
  const [symbol, setSymbol] = useState("NIFTY");
  const script = SCRIPTS.find((s) => s.symbol === symbol) ?? SCRIPTS[0];
  const refresh = useSimulatedAction(900);
  return (
    <Card loading={refresh.pending} loadingLabel="Refreshing chart...">
      <CardHeader
        title="Market"
        description={`${script.segment} · ${script.expiry}`}
        actions={
          <div className="flex items-center gap-1">
            <div className="w-44">
              <Select
                size="sm"
                options={SCRIPTS.map((s) => s.symbol)}
                value={symbol}
                onChange={(v) => refresh.run(() => setSymbol(v), 450)}
                aria-label="Chart symbol"
              />
            </div>
            <RefreshButton label="Refresh chart" spinning={refresh.pending} onClick={() => refresh.run()} />
          </div>
        }
      />
      <CardBody>
        <div className="mb-3 flex items-baseline gap-3">
          <span className="text-2xl font-semibold tabular-nums text-fg">{formatAmount(script.ltp)}</span>
          <span className={cn("text-sm font-medium", pnlClass(script.change))}>{formatPercent(script.change)}</span>
        </div>
        <TradingChart key={symbol} symbol={symbol} lastPrice={script.ltp} height={360} />
      </CardBody>
    </Card>
  );
}

function BalanceCard() {
  const b = balanceSummary;
  const refresh = useSimulatedAction(800);
  return (
    <Card loading={refresh.pending}>
      <CardBody>
        <div className="flex items-start justify-between">
          <p className="text-sm text-muted">Your Balance</p>
          <RefreshButton label="Refresh balance" spinning={refresh.pending} onClick={() => refresh.run()} className="-mr-2 -mt-1.5" />
        </div>
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-fg">{formatCurrency(b.balance)}</p>
        <div className="mt-5 divide-y divide-line">
          <KeyValue label="Net Equity" value={formatCurrency(b.netEquity)} />
          <KeyValue label="Total Margin" value={formatCurrency(b.totalMargin)} />
          <KeyValue label="Free Margin" value={formatCurrency(b.freeMargin)} />
          <KeyValue label="Margin Level" value={<span className="text-success">{b.marginLevel}%</span>} />
        </div>
      </CardBody>
    </Card>
  );
}

function QuickOrder({ onTrade }: { onTrade: (s: Script, side: Side) => void }) {
  const [symbol, setSymbol] = useState("NIFTY");
  const [type, setType] = useState("MARKET");
  const script = SCRIPTS.find((s) => s.symbol === symbol) ?? SCRIPTS[0];
  return (
    <Card>
      <CardHeader title="Quick Order" actions={<Badge tone="primary">LTP {formatAmount(script.ltp)}</Badge>} />
      <CardBody className="space-y-4">
        <Field label="Script">
          <Select options={SCRIPTS.map((s) => s.symbol)} value={symbol} onChange={setSymbol} />
        </Field>
        <SegmentedControl
          className="w-full"
          options={[
            { value: "MARKET", label: "Market" },
            { value: "LIMIT", label: "Limit" },
          ]}
          value={type}
          onChange={setType}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Lots">
            <Input type="number" defaultValue={1} min={1} />
          </Field>
          <Field label="Qty">
            <Input value={script.lotSize} readOnly className="bg-subtle" />
          </Field>
        </div>
        {type === "LIMIT" && (
          <Field label="Price">
            <Input type="number" step="0.05" defaultValue={script.ltp} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button variant="danger" onClick={() => onTrade(script, "SELL")}>
            Sell
          </Button>
          <Button variant="success" onClick={() => onTrade(script, "BUY")}>
            Buy
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

const money = (v: number) => <span className={pnlClass(v)}>{formatAmount(v)}</span>;

function ActivityTabs() {
  const [tab, setTab] = useState("latest");
  const initialLoad = useInitialLoad(750);
  const refresh = useSimulatedAction(800);
  const tableLoading: boolean | "skeleton" = initialLoad ? "skeleton" : refresh.pending;
  const tabs = [
    { value: "latest", label: "Latest Trades", count: latestTrades.length },
    { value: "pending", label: "Pending Orders", count: pendingOrders.length },
    { value: "rejection", label: "Rejection Logs", count: rejectionLogs.length },
    { value: "m2m", label: "M2M Alerts", count: m2mAlerts.length },
    { value: "auto", label: "Auto Square Off", count: autoSquareOff.length },
    { value: "alerts", label: "Alerts", count: systemAlerts.length },
  ];

  return (
    <Card className="mt-6 overflow-hidden">
      <div className="flex items-end gap-2 px-4 pt-3 sm:px-5">
        <Tabs items={tabs} value={tab} onChange={setTab} className="min-w-0 flex-1" />
        <RefreshButton label="Refresh activity" spinning={refresh.pending} onClick={() => refresh.run()} className="mb-1.5" />
      </div>
      <TabPanel value={tab}>
      {tab === "latest" && (
        <DataTable
          bare
          loading={tableLoading}
          data={latestTrades}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "time", header: "Time", sortable: true, cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "client", header: "Client", sortable: true, className: "font-medium" },
            { key: "message", header: "Message" },
            { key: "m2m", header: "M2M", align: "right", sortable: true, cell: (r) => money(r.m2m) },
            { key: "ledgerM2m", header: "Ledger + M2M", align: "right", cell: (r) => formatAmount(r.ledgerM2m) },
          ]}
        />
      )}
      {tab === "pending" && (
        <DataTable
          bare
          loading={tableLoading}
          data={pendingOrders}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "symbol", header: "Symbol", className: "font-medium" },
            { key: "market", header: "Market", cell: (r) => <Badge>{r.market}</Badge> },
            { key: "time", header: "Time", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "client", header: "Client" },
            { key: "type", header: "Trade Type", cell: (r) => <StatusBadge status={r.type.split(" ")[0]} /> },
            { key: "message", header: "Message" },
          ]}
        />
      )}
      {tab === "rejection" && (
        <DataTable
          bare
          loading={tableLoading}
          data={rejectionLogs}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "time", header: "Date Time", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "client", header: "Client" },
            { key: "segment", header: "Segment", cell: (r) => <Badge>{r.segment}</Badge> },
            { key: "script", header: "Script", className: "font-medium" },
            { key: "type", header: "Type", cell: (r) => <StatusBadge status={r.type} /> },
            { key: "lot", header: "Lot", align: "right" },
            { key: "rate", header: "Rate", align: "right", cell: (r) => formatAmount(r.rate) },
            { key: "reason", header: "Reason", cell: (r) => <span className="text-danger">{r.reason}</span> },
          ]}
        />
      )}
      {tab === "m2m" && (
        <DataTable
          bare
          loading={tableLoading}
          data={m2mAlerts}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "time", header: "Date Time", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "code", header: "Code", className: "font-medium" },
            { key: "ledger", header: "Ledger Balance", align: "right", cell: (r) => formatAmount(r.ledger) },
            { key: "lossAlert", header: "Loss Alert", align: "right", cell: (r) => `${r.lossAlert}%` },
            { key: "m2m", header: "M2M", align: "right", cell: (r) => money(r.m2m) },
            { key: "total", header: "Ledger + M2M", align: "right", cell: (r) => formatAmount(r.total) },
            { key: "limit", header: "M2M Limit", align: "right", cell: (r) => formatAmount(r.limit) },
          ]}
        />
      )}
      {tab === "auto" && (
        <DataTable
          bare
          loading={tableLoading}
          data={autoSquareOff}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "symbol", header: "Symbol", className: "font-medium" },
            { key: "time", header: "Time", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "client", header: "Client" },
            { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}
      {tab === "alerts" && (
        <DataTable
          bare
          loading={tableLoading}
          data={systemAlerts}
          rowKey={(r) => r.id}
          pageSize={5}
          columns={[
            { key: "device", header: "Device" },
            { key: "code", header: "Code", className: "font-medium" },
            { key: "message", header: "Message" },
            { key: "time", header: "Date & Time", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.time)}</span> },
            { key: "ip", header: "IP", className: "text-muted" },
          ] satisfies Column<(typeof systemAlerts)[number]>[]}
        />
      )}
      </TabPanel>
    </Card>
  );
}

/**
 * Sample data for the account area: create/edit account form, operator log,
 * roles & permissions, linked accounts. Static UI only.
 */
import { BROKERS, SCRIPTS, SEGMENTS, type AccountType, type Segment } from "./common";
import { allAccounts } from "./users";

/* ------------------------------------------------------------------ */
/* Create / edit account form                                          */
/* ------------------------------------------------------------------ */

export type TxnType = "CREDIT" | "DEBIT";
export type BrokerageType = "FIX" | "PERCENTAGE" | "LOT";
export type MarginType = "lot" | "amount" | "percentage";
export type LqvType = "LOT" | "QTY" | "VALUE";
export type TimeUnit = "sec" | "min" | "hr";

export interface BrokerRow {
  id: string;
  broker: string;
  partnership: string;
  active: boolean;
}

export interface CommissionRow {
  id: string;
  script: string;
  delivery: string;
  intraday: string;
}

export interface ScriptLimitRow {
  id: string;
  script: string;
  lqv: LqvType;
  minOrder: string;
  maxOrder: string;
  positionLimit: string;
  strike: string;
}

export interface BrokerCommission {
  delivery: string;
  intraday: string;
  rows: CommissionRow[];
}

export interface SegmentSettings {
  /* Brokerage */
  brokerageType: BrokerageType;
  deliveryComm: string;
  intradayComm: string;
  /** Dealer / master path */
  minPercentBrokerage: string;
  minLotBrokerage: string;
  minTypeBrokerage: string;
  commissions: CommissionRow[];
  /** Per broker row id (client accounts). */
  brokerCommissions: Record<string, BrokerCommission>;
  /* Margin */
  /** This segment's share of the account's All Segment Main Margin. */
  allocatedMargin: string;
  marginType: MarginType;
  marginValue: string;
  freeSpace: string;
  scriptLimits: ScriptLimitRow[];
  /* Other */
  orderLimitMin: string;
  orderLimitMax: string;
  minRateScriptBlock: string;
  scriptAccess: "allow" | "block";
  scripts: string[];
  shortSell: boolean;
  limitOrder: boolean;
  freshLimit: boolean;
  qtyTrading: boolean;
  noOfScript: string;
}

export const USER_TOGGLES = [
  { key: "orderBetweenHighLow", label: "Order between high / low", description: "Reject limit orders outside the day's range" },
  { key: "intradayAutoSquareUp", label: "Intraday auto square-up", description: "Close intraday positions at square-off time" },
  { key: "m2mLinkedWithLedger", label: "M2M linked with ledger", description: "Use ledger balance for M2M checks" },
  { key: "applyAutoSquare", label: "Apply auto square", description: "Auto square-off when M2M limits are hit" },
  { key: "bandScriptAllow", label: "Band script allow", description: "Allow trading in band-limited scripts" },
  { key: "newExpiryNotWork", label: "New expiry not work", description: "Block trading in newly listed expiries" },
  { key: "onlyPositionSquareoff", label: "Only position square-off", description: "User may only close existing positions" },
  { key: "rolloverInSquareMode", label: "Rollover when account in square mode", description: "Permit rollover while in square-off mode" },
  { key: "btstStbt", label: "BTST / STBT enable", description: "Allow carry-forward with today / tomorrow square times" },
] as const;

export type UserToggleKey = (typeof USER_TOGGLES)[number]["key"];

export interface AccountFormValues {
  accountType: AccountType | "";
  code: string;
  name: string;
  password: string;
  /** Password set by "Reset password" in the user list. */
  myPartnership: string;
  downlinePartnership: string;
  txnType: TxnType;
  openingBalance: string;
  notes: string;
  accountLimit: string;
  /** Broker only: partnership % used by default when this broker is linked to a client (1–100). */
  defaultPartnership: string;
  marketAccess: Segment[];

  toggles: Record<UserToggleKey, boolean>;
  alertPct: string;
  beepPct: string;
  m2mLoss: string;
  m2mProfit: string;
  expiryDateTime: string;
  todayTime: string;
  tomorrowTime: string;
  tradeSquareTime: string;
  /** Unit of tradeSquareTime. */
  tradeSquareUnit: TimeUnit;
  userMarketAccess: Segment[];
  segmentMargin: string;

  brokers: BrokerRow[];
  segments: Record<Segment, SegmentSettings>;
}

let uid = 0;
/** Small id helper for repeatable rows (client-side only). */
export const rowId = (prefix = "row") => `${prefix}-${Date.now().toString(36)}-${(uid++).toString(36)}`;

export const newCommissionRow = (id = rowId("c")): CommissionRow => ({ id, script: "ALL", delivery: "", intraday: "" });
export const newScriptLimitRow = (id = rowId("s")): ScriptLimitRow => ({
  id,
  script: "ALL",
  lqv: "LOT",
  minOrder: "",
  maxOrder: "",
  positionLimit: "",
  strike: "",
});

export function defaultSegmentSettings(): SegmentSettings {
  return {
    brokerageType: "FIX",
    deliveryComm: "",
    intradayComm: "",
    minPercentBrokerage: "",
    minLotBrokerage: "",
    minTypeBrokerage: "",
    commissions: [],
    brokerCommissions: {},
    allocatedMargin: "0",
    marginType: "lot",
    marginValue: "",
    freeSpace: "0",
    scriptLimits: [],
    orderLimitMin: "",
    orderLimitMax: "",
    minRateScriptBlock: "30",
    scriptAccess: "allow",
    scripts: [],
    shortSell: false,
    limitOrder: true,
    freshLimit: false,
    qtyTrading: false,
    noOfScript: "",
  };
}

export function emptyAccountForm(type: AccountType | "" = ""): AccountFormValues {
  return {
    accountType: type,
    code: "",
    name: "",
    password: "",
    myPartnership: "",
    downlinePartnership: "",
    txnType: "CREDIT",
    openingBalance: "0",
    notes: "",
    accountLimit: "",
    defaultPartnership: "",
    marketAccess: [],
    toggles: {
      orderBetweenHighLow: true,
      intradayAutoSquareUp: false,
      m2mLinkedWithLedger: false,
      applyAutoSquare: false,
      bandScriptAllow: false,
      newExpiryNotWork: false,
      rolloverInSquareMode: false,
      btstStbt: false,
      onlyPositionSquareoff: false,
    },
    alertPct: "",
    beepPct: "",
    m2mLoss: "",
    m2mProfit: "",
    expiryDateTime: "",
    todayTime: "12:00",
    tomorrowTime: "15:00",
    tradeSquareTime: "",
    tradeSquareUnit: "sec",
    userMarketAccess: [],
    segmentMargin: "",
    brokers: [{ id: "broker-0", broker: "", partnership: "", active: false }],
    segments: Object.fromEntries(SEGMENTS.map((s) => [s, defaultSegmentSettings()])) as Record<Segment, SegmentSettings>,
  };
}

/** Prefilled values for the Edit Account screen, built from the list mock. */
export function getAccountFormById(id: string): AccountFormValues | null {
  const acc = allAccounts.find((a) => a.id === id || a.loginId === id);
  if (!acc) return null;
  const base = emptyAccountForm(acc.type);
  const n = Number(acc.loginId.replace(/\D/g, "")) || 1;
  const markets: Segment[] = acc.type === "Broker" ? [] : ["NSE", "MCX", "NOPT"];
  const segments = { ...base.segments };
  segments.NSE = {
    ...segments.NSE,
    deliveryComm: "0.03",
    intradayComm: "0.01",
    marginValue: "25",
    commissions: [{ id: "NSE-c0", script: "ALL", delivery: "0.03", intraday: "0.01" }],
    scriptLimits: [{ id: "NSE-s0", script: "ALL", lqv: "LOT", minOrder: "1", maxOrder: "50", positionLimit: "200", strike: "" }],
    scripts: ["NIFTY", "BANKNIFTY"],
    orderLimitMin: "1",
    orderLimitMax: "100",
  };
  segments.MCX = { ...segments.MCX, brokerageType: "LOT", deliveryComm: "150", intradayComm: "100", marginValue: "10" };
  const brokers: BrokerRow[] =
    acc.type === "Client"
      ? [
          { id: "broker-0", broker: BROKERS[n % BROKERS.length].code, partnership: "20", active: true },
          { id: "broker-1", broker: BROKERS[(n + 1) % BROKERS.length].code, partnership: "10", active: false },
        ]
      : base.brokers;
  return {
    ...base,
    code: acc.loginId,
    name: acc.name,
    myPartnership: acc.type === "Client" ? "" : "10",
    downlinePartnership: acc.type === "Client" ? "" : "90",
    txnType: n % 2 ? "CREDIT" : "DEBIT",
    openingBalance: String(25000 + (n % 9) * 5000),
    notes: `Migrated from branch ${acc.master}`,
    accountLimit: acc.type === "Client" || acc.type === "Broker" ? "" : String(acc.counts.client + 10),
    marketAccess: markets,
    toggles: { ...base.toggles, intradayAutoSquareUp: true, m2mLinkedWithLedger: n % 2 === 0, btstStbt: n % 3 === 0 },
    alertPct: "80",
    beepPct: "90",
    m2mLoss: "50000",
    m2mProfit: "100000",
    expiryDateTime: "2027-03-31T15:30",
    tradeSquareTime: "120",
    userMarketAccess: markets,
    segmentMargin: "500000",
    brokers,
    segments,
  };
}

/** Script choices per segment for commission / limit rows and allow lists. */
export const SEGMENT_SCRIPTS: Record<Segment, string[]> = {
  NSE: SCRIPTS.filter((s) => s.segment === "NSE").map((s) => s.symbol).concat(["SBIN", "ICICIBANK", "ABB", "BERGEPAINT"]),
  MCX: SCRIPTS.filter((s) => s.segment === "MCX").map((s) => s.symbol).concat(["ALUMINIUM", "ZINC", "LEAD"]),
  NOPT: ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY", "SENSEX"],
  MOPT: ["GOLD", "SILVER", "CRUDEOIL", "NATURALGAS"],
  NCDS: ["USDINR", "EURINR", "GBPINR", "JPYINR"],
  FOREX: ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "AUDUSD"],
  COMEX: ["GC", "SI", "HG", "CL", "NG"],
  GLOBAL: ["US30", "NAS100", "SPX500", "GER40", "UK100"],
};

/* ------------------------------------------------------------------ */
/* Operator user log                                                   */
/* ------------------------------------------------------------------ */

export interface OperatorLog {
  id: string;
  client: string;
  code: string;
  ip: string;
  device: "Web" | "Android" | "iOS";
  /** "YYYY-MM-DDTHH:mm:ss" */
  time: string;
}

const opClients = [
  ["8474435", "AKH08"], ["8474436", "RVS12"], ["8474440", "MKN03"], ["8474452", "SGV21"],
  ["8474461", "JDK07"], ["8474470", "DPK15"], ["8474488", "BSU09"],
] as const;
const opDevices: OperatorLog["device"][] = ["Web", "Android", "Web", "iOS"];

export const operatorLogs: OperatorLog[] = Array.from({ length: 22 }, (_, i) => {
  const [client, code] = opClients[i % opClients.length];
  const day = 12 - Math.floor(i / 3);
  const h = 9 + ((i * 5) % 8);
  const m = (i * 17) % 60;
  const s = (i * 23) % 60;
  return {
    id: `op-${i}`,
    client,
    code: `${code}${["JIOFIN", "NIFTY", "GOLD"][i % 3]}`,
    ip: `160.250.${29 + (i % 7)}.${(94 + i * 13) % 255}`,
    device: opDevices[i % opDevices.length],
    time: `2026-12-${String(Math.max(day, 1)).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
  };
});

/* ------------------------------------------------------------------ */
/* Roles & permissions                                                 */
/* ------------------------------------------------------------------ */

/** Fixed roles (same ids as the backend). Only the name can be edited; no create or delete. */
export interface Role {
  id: string;
  name: string;
  slug: string;
  level: number;
  users: number;
}

export const roles: Role[] = [
  { id: "1", name: "Super Admin", slug: "super_admin", level: 1, users: 1 },
  { id: "2", name: "Sub Admin", slug: "sub_admin", level: 2, users: 4 },
  { id: "3", name: "Super Master", slug: "super_master", level: 3, users: 6 },
  { id: "4", name: "Master", slug: "master", level: 4, users: 12 },
  { id: "5", name: "Dealer", slug: "dealer", level: 5, users: 18 },
  { id: "6", name: "Broker", slug: "broker", level: 6, users: 7 },
  { id: "7", name: "Client", slug: "client", level: 7, users: 64 },
];

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete"] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export interface PermissionModule {
  id: string;
  name: string;
  /** Actions this module supports (others are shown as n/a). */
  actions: PermissionAction[];
}

export interface PermissionGroup {
  id: string;
  name: string;
  modules: PermissionModule[];
}

const all = [...PERMISSION_ACTIONS];
const viewOnly: PermissionAction[] = ["view"];

export const permissionGroups: PermissionGroup[] = [
  {
    id: "dashboard",
    name: "Dashboard",
    modules: [
      { id: "dashboard.overview", name: "Overview", actions: viewOnly },
      { id: "dashboard.market-watch", name: "Market Watch", actions: ["view", "edit"] },
    ],
  },
  {
    id: "trading",
    name: "Trading",
    modules: [
      { id: "trading.trades", name: "Trades", actions: all },
      { id: "trading.manual", name: "Manual Trading", actions: ["view", "create"] },
      { id: "trading.bulk", name: "Bulk Trading", actions: ["view", "create"] },
      { id: "trading.margin", name: "Margin Management", actions: ["view", "edit"] },
    ],
  },
  {
    id: "reports",
    name: "Reports",
    modules: [
      { id: "reports.position", name: "Position Report", actions: ["view", "edit"] },
      { id: "reports.ledger", name: "Ledger Report", actions: viewOnly },
      { id: "reports.bill", name: "Weekly Bill", actions: ["view", "create"] },
    ],
  },
  {
    id: "users",
    name: "Users",
    modules: [
      { id: "users.customer", name: "Customer", actions: all },
      { id: "users.master", name: "Master", actions: all },
      { id: "users.broker", name: "Broker", actions: all },
      { id: "users.reset-password", name: "Reset Password", actions: ["edit"] },
      { id: "users.roles", name: "Roles & Permissions", actions: all },
    ],
  },
  {
    id: "logs",
    name: "Logs",
    modules: [
      { id: "logs.trade", name: "Trade Logs", actions: viewOnly },
      { id: "logs.operator", name: "Operator User Log", actions: viewOnly },
      { id: "logs.rejection", name: "Rejection Logs", actions: ["view", "delete"] },
    ],
  },
  {
    id: "financials",
    name: "Financials",
    modules: [
      { id: "financials.cash-book", name: "Cash Book", actions: all },
      { id: "financials.jv", name: "JV Entry", actions: all },
    ],
  },
  {
    id: "settings",
    name: "Settings",
    modules: [
      { id: "settings.scripts", name: "Script Settings", actions: ["view", "edit"] },
      { id: "settings.alerts", name: "Alert Settings", actions: ["view", "edit"] },
    ],
  },
];

/** Permission keys look like "users.customer:edit". */
export const permKey = (moduleId: string, action: PermissionAction) => `${moduleId}:${action}`;

export function getRolePermissions(roleId: string): string[] {
  const idx = Math.max(0, roles.findIndex((r) => r.id === roleId));
  const keys: string[] = [];
  permissionGroups.forEach((g, gi) =>
    g.modules.forEach((m, mi) =>
      m.actions.forEach((a, ai) => {
        // Higher roles get more; deterministic pattern per role.
        if (idx <= 1 || (gi + mi + ai + idx) % (idx + 1) === 0 || a === "view") keys.push(permKey(m.id, a));
      }),
    ),
  );
  return idx === roles.length - 1 ? keys.filter((k) => k.endsWith(":view")) : keys;
}

/* ------------------------------------------------------------------ */
/* Linked accounts (change password screen)                            */
/* ------------------------------------------------------------------ */

export interface LinkedAccount {
  id: string;
  code: string;
  name: string;
  platform: "web" | "mobile";
  linkedOn: string;
}

export const linkedAccounts: LinkedAccount[] = [
  { id: "la-1", code: "M1031", name: "Rajesh Patel", platform: "web", linkedOn: "18 Sep 2026" },
  { id: "la-2", code: "SM1020", name: "Amit Shah", platform: "mobile", linkedOn: "02 Nov 2026" },
];

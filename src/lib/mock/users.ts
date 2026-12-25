import type { AccountType } from "./common";

/**
 * Account hierarchy (static demo data).
 *
 * Roles: Super Admin, Sub Admin, Super Master, Master, Dealer, Broker, Client.
 *
 *   Super Admin ─► Sub Admin
 *   Sub Admin ─► Super Master, Master, Dealer, Broker, Client
 *   Super Master ─► Master, Dealer, Broker, Client
 *   Master ─► Dealer, Broker, Client
 *   Dealer ─► Client
 *   Broker: linked to clients (earns brokerage share), creates no accounts.
 *
 * Every account keeps `parentId` (null = created by Super Admin), so the upline
 * chain and the downline tree are computed from it.
 */

/** Who can be logged in (the demo "View as" roles). */
export const VIEWER_ROLES = ["Super Admin", "Sub Admin", "Super Master", "Master", "Dealer", "Broker"] as const;
export type ViewerRole = (typeof VIEWER_ROLES)[number];

/** Account types each role may create. */
export const CREATABLE_BY: Record<ViewerRole, AccountType[]> = {
  "Super Admin": ["Sub Admin"],
  "Sub Admin": ["Super Master", "Master", "Dealer", "Broker", "Client"],
  "Super Master": ["Master", "Dealer", "Broker", "Client"],
  Master: ["Dealer", "Broker", "Client"],
  Dealer: ["Client"],
  Broker: [],
};

/** Short code for a role / account type, e.g. "Created under ADMIN001 (SA)". */
export const ROLE_SHORT: Record<ViewerRole | AccountType, string> = {
  "Super Admin": "SA",
  "Sub Admin": "SA",
  "Super Master": "SM",
  Master: "M",
  Dealer: "D",
  Broker: "B",
  Client: "C",
};

/** Display name for an account type or role. */
export const typeLabel = (t: AccountType | "Super Admin") => t;

export interface Account {
  id: string;
  name: string;
  loginId: string;
  type: AccountType;
  /** Direct upline account id; null = created by Super Admin. */
  parentId: string | null;
  /** Clients only: linked broker's id. */
  brokerId: string | null;
  /** YYYY-MM-DD */
  joinDate: string;
  /** "YYYY-MM-DD HH:mm:ss" of the latest trade (own, or anywhere in the downline); "" = never. */
  lastTrade: string;
  active: boolean;
  /** Password applied by "Reset password" (set on the account's Account setting tab). */
  defaultPassword: string;
  /* Kept for older screens */
  master: string;
  broker: string;
  endDate: string;
  ledgerView: boolean;
  partnership: number;
  counts: { client: number; broker: number; dealer: number; master: number; superMaster: number };
}

export const SUPER_ADMIN = { id: "ADMIN001", name: "Super Admin", loginId: "ADMIN001", type: "Super Admin" as const };

const FIRST = [
  "Mehul", "Sagar", "Jignesh", "Ravi", "Dhaval", "Bhavesh", "Chirag", "Parth", "Kishan", "Nirav", "Ankit", "Hiren",
  "Yash", "Darshan", "Milan", "Shyam", "Kunal", "Hardik", "Pratik", "Vivek", "Jay", "Krunal", "Harsh", "Rohit",
];
const LAST = [
  "Kanani", "Vaghasiya", "Dholakiya", "Savani", "Ponkiya", "Sutariya", "Gajera", "Lakhani", "Ramani", "Bhalala",
  "Moradiya", "Kakadiya", "Dudhat", "Vekariya", "Gondaliya", "Patel", "Shah", "Mehta", "Desai", "Joshi",
];
const PREFIX: Record<AccountType, string> = { "Sub Admin": "SA", "Super Master": "SM", Master: "M", Dealer: "D", Broker: "B", Client: "C" };
const START: Record<AccountType, number> = { "Sub Admin": 101, "Super Master": 201, Master: 301, Dealer: 401, Broker: 601, Client: 1001 };

const raw: Account[] = [];
const next = { ...START };
let seq = 0;

function add(type: AccountType, parentId: string | null): string {
  const n = next[type]++;
  const i = seq++;
  const loginId = `${PREFIX[type]}${n}`;
  const month = 7 + (i % 5); // Aug..Dec
  const day = ((i * 7) % 27) + 1;
  const joinDate = `2026-${String(month + 1).padStart(2, "0")}-${String(month === 11 ? Math.min(day, 12) : day).padStart(2, "0")}`;
  let lastTrade = "";
  if (type === "Client" && i % 9 !== 4) {
    const d = 12 - (i % 6);
    const h = 9 + (i % 7);
    const m = (i * 13) % 60;
    const s = (i * 29) % 60;
    lastTrade = `2026-12-${String(d).padStart(2, "0")} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  raw.push({
    id: loginId,
    name: `${FIRST[(i * 5) % FIRST.length]} ${LAST[(i * 3 + 1) % LAST.length]}`,
    loginId,
    type,
    parentId,
    brokerId: null,
    joinDate,
    lastTrade,
    active: i % 7 !== 5,
    defaultPassword: `Bull@${n}`,
    master: "",
    broker: "",
    endDate: joinDate.replace("2026", "2027"),
    ledgerView: i % 3 !== 1,
    partnership: 5 + (i % 6) * 5,
    counts: { client: 0, broker: 0, dealer: 0, master: 0, superMaster: 0 },
  });
  return loginId;
}

function dealer(parent: string) {
  const d = add("Dealer", parent);
  add("Client", d);
  add("Client", d);
}
function master(parent: string) {
  const m = add("Master", parent);
  add("Broker", m);
  dealer(m);
  add("Client", m);
  add("Client", m);
}
for (let s = 0; s < 3; s++) {
  const sa = add("Sub Admin", null);
  for (let k = 0; k < 2; k++) {
    const sm = add("Super Master", sa);
    master(sm);
    master(sm);
    dealer(sm);
    add("Client", sm);
    add("Client", sm);
  }
  master(sa);
  dealer(sa);
  add("Client", sa);
  add("Client", sa);
}

const byId = new Map(raw.map((a) => [a.id, a]));
const children = new Map<string | null, Account[]>();
raw.forEach((a) => children.set(a.parentId, [...(children.get(a.parentId) ?? []), a]));

/** Direct accounts under an id (null = under Super Admin). */
export const childrenOf = (id: string | null) => children.get(id) ?? [];

/** Every account below an id, depth-first. */
export function downlineOf(id: string | null): Account[] {
  return childrenOf(id).flatMap((c) => [c, ...downlineOf(c.id)]);
}

/** Upline chain from the top (Sub Admin) down to the direct parent. */
export function uplineOf(acc: Account): Account[] {
  const chain: Account[] = [];
  let p = acc.parentId ? byId.get(acc.parentId) : undefined;
  while (p) {
    chain.unshift(p);
    p = p.parentId ? byId.get(p.parentId) : undefined;
  }
  return chain;
}

export const accountById = (id: string) => byId.get(id);

// Fill derived fields: latest trade in downline, nearest master/broker, counts.
for (const a of raw) {
  const down = downlineOf(a.id);
  const latest = [a.lastTrade, ...down.map((d) => d.lastTrade)].sort().at(-1) ?? "";
  a.lastTrade = latest;
  const up = uplineOf(a);
  const m = [...up].reverse().find((u) => u.type === "Master");
  a.master = m?.name ?? "";
  const b = m ? childrenOf(m.id).find((c) => c.type === "Broker") : undefined;
  a.broker = b?.name ?? "";
  if (a.type === "Client") a.brokerId = b?.id ?? null;
  a.counts = {
    client: down.filter((d) => d.type === "Client").length,
    broker: down.filter((d) => d.type === "Broker").length,
    dealer: down.filter((d) => d.type === "Dealer").length,
    master: down.filter((d) => d.type === "Master").length,
    superMaster: down.filter((d) => d.type === "Super Master").length,
  };
}

export const allAccounts: Account[] = raw;

export const accountsByType = Object.fromEntries(
  (["Sub Admin", "Super Master", "Master", "Dealer", "Broker", "Client"] as AccountType[]).map((t) => [t, raw.filter((a) => a.type === t)]),
) as Record<AccountType, Account[]>;

/** Demo login per role: Super Admin, or the first account of that type. */
export function viewerFor(role: ViewerRole) {
  if (role === "Super Admin") return { ...SUPER_ADMIN, role };
  const a = raw.find((x) => x.type === role)!;
  return { id: a.id, name: a.name, loginId: a.loginId, type: a.type, role };
}
export type Viewer = ReturnType<typeof viewerFor>;

/** Accounts the viewer can see: everything for Super Admin, a broker's linked clients, otherwise their own downline. */
export function scopeFor(viewer: Viewer): Account[] {
  if (viewer.role === "Super Admin") return raw;
  if (viewer.role === "Broker") return raw.filter((a) => a.brokerId === viewer.id);
  return downlineOf(viewer.id);
}

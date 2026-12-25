/**
 * Shared sample data used across screens (static UI, no API).
 * Keep area-specific mock data in its own file next to this one.
 */

export const SEGMENTS = ["NSE", "MCX", "NOPT", "MOPT", "NCDS", "COMEX", "FOREX", "GLOBAL"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const ACCOUNT_TYPES = ["Sub Admin", "Super Master", "Master", "Dealer", "Broker", "Client"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ORDER_TYPES = ["Market", "Limit", "Stop Loss"] as const;
export const TRADE_SIDES = ["Buy", "Sell"] as const;

export interface PersonOption {
  code: string;
  name: string;
}

export const MASTERS: PersonOption[] = [
  { code: "M-1001", name: "Rajesh Patel" },
  { code: "M-1002", name: "Amit Shah" },
  { code: "M-1003", name: "Vikram Mehta" },
  { code: "M-1004", name: "Nilesh Desai" },
];

export const BROKERS: PersonOption[] = [
  { code: "B-2001", name: "Hardik Joshi" },
  { code: "B-2002", name: "Kunal Trivedi" },
  { code: "B-2003", name: "Pratik Bhatt" },
];

export const CLIENTS: PersonOption[] = [
  { code: "C-1042", name: "Mehul Kanani" },
  { code: "C-1043", name: "Sagar Vaghasiya" },
  { code: "C-1044", name: "Jignesh Dholakiya" },
  { code: "C-1045", name: "Ravi Savani" },
  { code: "C-1046", name: "Dhaval Ponkiya" },
  { code: "C-1047", name: "Bhavesh Sutariya" },
  { code: "C-1048", name: "Chirag Gajera" },
  { code: "C-1049", name: "Parth Lakhani" },
];

/** {value,label} lists ready for <Select options={...}> */
export const toPersonOptions = (list: PersonOption[]) =>
  list.map((p) => ({ value: p.code, label: `${p.code} · ${p.name}` }));

export const masterOptions = toPersonOptions(MASTERS);
export const brokerOptions = toPersonOptions(BROKERS);
/** Mock: each broker's Default Partnership (set on the broker's own account), used to pre-fill a client's broker row. */
export const brokerDefaultPartnership = (code: string) => {
  const i = BROKERS.findIndex((b) => b.code === code);
  return i < 0 ? "" : String(10 + (i % 4) * 5);
};
export const clientOptions = toPersonOptions(CLIENTS);

export interface Script {
  symbol: string;
  segment: Segment;
  expiry: string;
  lotSize: number;
  ltp: number;
  change: number; // percent
}

export const SCRIPTS: Script[] = [
  { symbol: "NIFTY", segment: "NSE", expiry: "26 Dec 2026", lotSize: 75, ltp: 24812.35, change: 0.62 },
  { symbol: "BANKNIFTY", segment: "NSE", expiry: "26 Dec 2026", lotSize: 30, ltp: 53640.1, change: -0.41 },
  { symbol: "RELIANCE", segment: "NSE", expiry: "26 Dec 2026", lotSize: 500, ltp: 1289.45, change: 1.18 },
  { symbol: "HDFCBANK", segment: "NSE", expiry: "26 Dec 2026", lotSize: 550, ltp: 1742.8, change: -0.27 },
  { symbol: "TCS", segment: "NSE", expiry: "26 Dec 2026", lotSize: 175, ltp: 4128.6, change: 0.35 },
  { symbol: "INFY", segment: "NSE", expiry: "26 Dec 2026", lotSize: 400, ltp: 1896.2, change: -1.02 },
  { symbol: "GOLD", segment: "MCX", expiry: "05 Feb 2027", lotSize: 100, ltp: 77420, change: 0.48 },
  { symbol: "SILVER", segment: "MCX", expiry: "05 Mar 2027", lotSize: 30, ltp: 91850, change: 1.36 },
  { symbol: "CRUDEOIL", segment: "MCX", expiry: "19 Dec 2026", lotSize: 100, ltp: 6012, change: -2.14 },
  { symbol: "NATURALGAS", segment: "MCX", expiry: "26 Dec 2026", lotSize: 1250, ltp: 278.4, change: 3.05 },
  { symbol: "COPPER", segment: "MCX", expiry: "31 Dec 2026", lotSize: 2500, ltp: 812.65, change: 0.12 },
  { symbol: "NIFTY 25000 CE", segment: "NOPT", expiry: "26 Dec 2026", lotSize: 75, ltp: 142.3, change: 8.4 },
  { symbol: "NIFTY 24500 PE", segment: "NOPT", expiry: "26 Dec 2026", lotSize: 75, ltp: 98.75, change: -6.2 },
  { symbol: "XAUUSD", segment: "FOREX", expiry: "Spot", lotSize: 1, ltp: 2654.2, change: 0.22 },
  { symbol: "EURUSD", segment: "FOREX", expiry: "Spot", lotSize: 1000, ltp: 1.0832, change: -0.08 },
];

export const scriptOptions = SCRIPTS.map((s) => ({ value: s.symbol, label: s.symbol }));

export const EXPIRY_DATES = ["19 Dec 2026", "26 Dec 2026", "30 Jan 2027", "05 Feb 2027", "27 Feb 2027"];

export const VALANS = [
  "08 Dec 2026 – 12 Dec 2026",
  "01 Dec 2026 – 05 Dec 2026",
  "24 Nov 2026 – 28 Nov 2026",
  "17 Nov 2026 – 21 Nov 2026",
];

export const marketSeries = [
  24180, 24236, 24205, 24310, 24355, 24290, 24402, 24468, 24431, 24515, 24580, 24542, 24610, 24655, 24598,
  24702, 24688, 24745, 24790, 24760, 24812,
];
export const marketLabels = [
  "09:15", "09:35", "09:55", "10:15", "10:35", "10:55", "11:15", "11:35", "11:55", "12:15", "12:35",
  "12:55", "13:15", "13:35", "13:55", "14:15", "14:35", "14:55", "15:05", "15:15", "15:30",
];

export const balanceSummary = {
  balance: 1328328.89,
  netEquity: 1412640.5,
  totalMargin: 386200,
  freeMargin: 1026440.5,
  marginLevel: 365.8,
};

export const latestTrades = [
  { id: 1, time: "15:12:08", client: "C-1042", message: "BUY 2 lot NIFTY @ 24,805.10", m2m: 4820.5, ledgerM2m: 128420.5 },
  { id: 2, time: "15:09:44", client: "C-1045", message: "SELL 1 lot GOLD @ 77,412.00", m2m: -1260, ledgerM2m: 86540 },
  { id: 3, time: "15:04:21", client: "C-1043", message: "BUY 5 lot CRUDEOIL @ 6,018.00", m2m: -9300, ledgerM2m: 41200 },
  { id: 4, time: "14:58:02", client: "C-1047", message: "SELL 3 lot BANKNIFTY @ 53,655.40", m2m: 2715, ledgerM2m: 215310 },
  { id: 5, time: "14:51:37", client: "C-1044", message: "BUY 1 lot SILVER @ 91,780.00", m2m: 2100, ledgerM2m: 64250 },
  { id: 6, time: "14:46:15", client: "C-1048", message: "BUY 10 lot NATURALGAS @ 276.80", m2m: 20000, ledgerM2m: 152000 },
];

export const pendingOrders = [
  { id: 1, symbol: "NIFTY", market: "NSE", time: "15:10:02", client: "C-1046", type: "Buy Limit", message: "2 lot @ 24,750.00" },
  { id: 2, symbol: "GOLD", market: "MCX", time: "14:52:40", client: "C-1042", type: "Sell Limit", message: "1 lot @ 77,600.00" },
  { id: 3, symbol: "RELIANCE", market: "NSE", time: "14:30:11", client: "C-1049", type: "Buy Stop", message: "1 lot @ 1,295.00" },
];

export const rejectionLogs = [
  { id: 1, time: "15:01:12", client: "C-1043", segment: "MCX", script: "CRUDEOIL", type: "Buy", lot: 20, rate: 6020, reason: "Max lot limit exceeded" },
  { id: 2, time: "14:22:45", client: "C-1047", segment: "NSE", script: "BANKNIFTY", type: "Sell", lot: 4, rate: 53600, reason: "Insufficient margin" },
  { id: 3, time: "13:48:09", client: "C-1045", segment: "NOPT", script: "NIFTY 25000 CE", type: "Buy", lot: 2, rate: 140, reason: "Script blocked for client" },
];

export const m2mAlerts = [
  { id: 1, time: "15:05:00", code: "C-1043", ledger: 50500, lossAlert: 80, m2m: -40400, total: 10100, limit: 50000 },
  { id: 2, time: "14:40:00", code: "C-1049", ledger: 32000, lossAlert: 70, m2m: -22800, total: 9200, limit: 30000 },
];

export const autoSquareOff = [
  { id: 1, symbol: "CRUDEOIL", time: "15:06:30", client: "C-1043", status: "Executed" },
  { id: 2, symbol: "NIFTY 24500 PE", time: "14:12:05", client: "C-1046", status: "Executed" },
];

export const systemAlerts = [
  { id: 1, device: "Web", code: "C-1042", message: "Login from new device", time: "12 Dec 2026, 09:12", ip: "103.21.58.14" },
  { id: 2, device: "Android", code: "C-1048", message: "Password changed", time: "12 Dec 2026, 08:40", ip: "49.36.112.7" },
  { id: 3, device: "iOS", code: "M-1002", message: "Account limit reached (50/50)", time: "11 Dec 2026, 18:22", ip: "157.32.9.201" },
];

import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  FileCog,
  FileText,
  Gauge,
  KeyRound,
  LineChart,
  Megaphone,
  ScrollText,
  Settings,
  SlidersHorizontal,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavLink {
  name: string;
  href: string;
}

export interface NavItem {
  name: string;
  icon: LucideIcon;
  href?: string;
  children?: NavLink[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/** Sidebar menu: pages arranged by what each screen does. */
const allItems: NavItem[] = [
  { name: "Dashboard", icon: Gauge, href: "/" },
  { name: "Market Watch", icon: LineChart, href: "/market-watch" },
  { name: "Position Report", icon: BarChart3, href: "/position-report" },
  {
    name: "Trades",
    icon: ArrowLeftRight,
    children: [
      { name: "Trades", href: "/trades" },
      { name: "Manual Trading", href: "/manualtrading" },
      { name: "Bulk Trading", href: "/bulk-trading" },
      { name: "Margin Management", href: "/marginmanagement" },
    ],
  },
  {
    name: "Users",
    icon: Users,
    children: [
      { name: "All Users", href: "/admin_side_user" },
      { name: "Sub Admin", href: "/sub_admin" },
      { name: "Super Master", href: "/sub_Master" },
      { name: "Master", href: "/master" },
      { name: "Dealer", href: "/dealer" },
      { name: "Broker", href: "/broker" },
      { name: "Client", href: "/customer" },
    ],
  },
  { name: "Create Account", icon: UserPlus, href: "/create-account" },
  {
    name: "Roles & Permissions",
    icon: KeyRound,
    children: [
      { name: "Roles", href: "/roles" },
      { name: "User Permissions", href: "/user-permissions" },
    ],
  },
  {
    name: "Financials",
    icon: Wallet,
    children: [
      { name: "Cash Book", href: "/add-cash-book" },
      { name: "Cash and Deposit Entry", href: "/cash-and-deposit-entry" },
      { name: "JV", href: "/jv" },
      { name: "JV Broker", href: "/jv-broker" },
    ],
  },
  {
    name: "Reports",
    icon: FileText,
    children: [
      { name: "Summary Report", href: "/summary-report" },
      { name: "Client Overall Report", href: "/admin-side-client-overall-report" },
      { name: "All Reports", href: "/all-reports" },
      { name: "Ledger Reports", href: "/ledger-reports" },
      { name: "Trial Balance", href: "/trial-balance-reports" },
      { name: "Client Cr Dr Reports", href: "/client-cr-dr-reports" },
      { name: "No Trade Place", href: "/no-trade-place" },
      { name: "Mismatch Reports", href: "/mismatch-reports" },
    ],
  },
  {
    name: "Logs",
    icon: ScrollText,
    children: [
      { name: "Trade Logs", href: "/logs" },
      { name: "User Edit Logs", href: "/usereditlogs" },
      { name: "Operator User Log", href: "/operator_user" },
      { name: "Ledger Log", href: "/ledger" },
      { name: "Rejection Logs", href: "/rejectionlogs" },
      { name: "Auto Square Off List", href: "/auto-square-off-list" },
    ],
  },
  {
    name: "Script Settings",
    icon: FileCog,
    children: [
      { name: "Script List", href: "/script-list" },
      { name: "Add Expiry", href: "/add-expiry" },
      { name: "Banned and Blocked Script", href: "/banned-and-blocked-script" },
      { name: "Allow Block Script", href: "/allow-block-script" },
      { name: "Set NOPT Strike Range", href: "/set-nopt-strike-range" },
    ],
  },
  {
    name: "Lot Qty Settings",
    icon: SlidersHorizontal,
    children: [
      { name: "Master Wise Lot Qty", href: "/set-master-wise-lot-qty" },
      { name: "Master Wise Lot Qty Data", href: "/set-master-wise-lot-qty-data" },
      { name: "Master Wise Lot Qty Approved", href: "/set-master-wise-lot-qty-approved" },
    ],
  },
  {
    name: "Trading Controls",
    icon: SlidersHorizontal,
    children: [
      { name: "All User Stop Trading", href: "/all-user-stop-trading" },
      { name: "Add Valan", href: "/add-valan" },
      { name: "Broker Refresh", href: "/broker-refresh" },
    ],
  },
  {
    name: "Holidays",
    icon: CalendarDays,
    children: [
      { name: "Add Holiday", href: "/add-holiday" },
      { name: "Master Wise Holiday Form", href: "/set-holiday-form" },
      { name: "Master Wise Holiday Time", href: "/set-holiday-time" },
      { name: "Master Wise Holiday Segment", href: "/set-holiday-sagment" },
    ],
  },
  {
    name: "Notifications",
    icon: Megaphone,
    children: [{ name: "Notification Marquee", href: "/add-notification-marquee" }],
  },
  { name: "Settings", icon: Settings, href: "/settings" },
];

const byName = (name: string) => allItems.find((i) => i.name === name)!;

export const navSections: NavSection[] = [
  { title: "Overview", items: ["Dashboard", "Market Watch", "Position Report"].map(byName) },
  { title: "Trading", items: ["Trades"].map(byName) },
  { title: "Users & Access", items: ["Users", "Create Account", "Roles & Permissions"].map(byName) },
  { title: "Finance", items: ["Financials", "Reports"].map(byName) },
  { title: "Activity", items: ["Logs"].map(byName) },
  { title: "Settings", items: ["Script Settings", "Lot Qty Settings", "Trading Controls", "Holidays", "Notifications", "Settings"].map(byName) },
];

export const navItems: NavItem[] = navSections.flatMap((s) => s.items);

/** Account menu links (header user dropdown). */
export const accountLinks: NavLink[] = [
  { name: "Change Password", href: "/change-password" },
  { name: "Alert Setting", href: "/alert-seeting" },
  { name: "Appearance Settings", href: "/appearance-settings" },
];

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

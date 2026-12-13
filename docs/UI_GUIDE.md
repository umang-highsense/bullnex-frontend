# Bullnex frontend – UI guide

Static UI only: **no API calls, no fetch, no axios**. Every screen uses sample data from `src/lib/mock/*`.
Functionality (features, fields, workflows) comes from the old app (`design-reference/*.md` one level up);
**layout and structure are our own** – do not copy the old TailAdmin structure or styles.

## Stack
Next.js 16 App Router · React 19 · TypeScript (strict) · Tailwind CSS v4 · lucide-react icons · lightweight-charts.

## Where things go
| What | Where |
|---|---|
| Route | `src/app/(app)/<route>/page.tsx` – server component, exports `metadata`, renders one feature view |
| Screen UI | `src/components/features/<area>/<name>-view.tsx` – `"use client"` |
| Area-only shared pieces | `src/components/features/<area>/*` |
| Sample data | `src/lib/mock/<area>.ts` (shared lists in `src/lib/mock/common.ts`) |
| Shared UI kit | `src/components/ui` – import from `@/components/ui` |

Dynamic routes: `params` is a Promise – `export default async function Page(props: PageProps<"/x/[id]">) { const { id } = await props.params; }`

## Theme ("Midnight Blue")
Never hard-code colours (no `#hex`, no `bg-blue-600`, no `dark:` overrides). Use semantic tokens that switch with the theme:
- Surfaces: `bg-canvas` (page), `bg-surface` (cards), `bg-subtle` (insets, hovers, table heads)
- Borders: `border-line`, `border-line-strong`
- Text: `text-fg`, `text-muted`, `text-faint`
- Accent: `bg-primary text-primary-fg`, `bg-primary-soft text-primary`
- Market colours: `text-success`/`bg-success-soft` = **up / buy / credit**, `text-danger`/`bg-danger-soft` = **down / sell / debit**, plus `warning`, `info`
- Helpers in `@/lib/utils`: `cn`, `formatAmount` (Indian grouping), `formatCurrency`, `formatPercent`, `pnlClass(n)`
- Numbers in tables/tiles: `tabular-nums`

## Components (all in `@/components/ui`)
- **Page**: `PageHeader` (title, description, breadcrumbs, actions) at the top of every screen; `PageSection` for vertical rhythm.
- **Layout blocks**: `Card`, `CardHeader` (title/description/actions/icon), `CardBody`, `CardFooter`; `Card interactive` for hover-lift.
- **Forms**: always wrap controls in `Field` (label, required, hint, error); lay out with `FormGrid cols={1|2|3|4}`.
  - `Input` (leftIcon, rightSlot), `Textarea`
  - `Select` – searchable dropdown, `onChange(value: string)`, `clearable`, auto search box at 7+ options
  - `MultiSelect` – `value: string[]`, select all
  - `DatePicker` (`"YYYY-MM-DD"`), `DateRangePicker` (`{from,to}` + presets), `TimePicker` (`"HH:mm"`, `minuteStep`, `withSeconds`), `DateTimePicker` (`"YYYY-MM-DDTHH:mm"`)
  - `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch` (`tone="status"` for active/inactive), `SegmentedControl` (Buy/Sell with `tones`)
  - **Never** use native `<select>`, `<input type="date|time|datetime-local">`.
- **Filters**: `FilterBar` (fields + Search/Reset; collapses on mobile).
- **Data**: `DataTable` (columns with `cell`, `sortable`, `align`; search, pagination 5/10/25/50, selection, `footer` + `TotalsRow` for totals, `bare` inside a Card), `StatCard`, `KeyValue`, `Badge`, `StatusBadge` (auto colours Active/Pending/Buy/Sell/Cr/Dr...).
- **Overlays**: `Modal` (footer buttons), `ConfirmDialog` (delete/exit/rollover/square-off), `DropdownMenu` (row actions), `Popover`.
- **Navigation**: `Tabs` (`underline` | `pill`, sliding indicator) + `TabPanel value={tab}` around tab content (fade-in).
- **States**: `EmptyState`, `LoadingState`, `Skeleton`, `Spinner`.
- **Charts**: `TradingChart` (candles/line/area, volume, MA, timeframes, fullscreen), `AreaChart`, `Sparkline`.
- **Tooltip** (required): `<Tooltip content="Export to Excel" side="top|bottom|left|right" shortcut="Ctrl E"><Button …/></Tooltip>`. The ONE tooltip design: wrap every icon-only button and any hint text with it. **Never use the `title=` attribute.** Icon-only buttons still need `aria-label`.
- **Feedback**: `useToast()` from `@/components/providers/toast-provider` – call `toast({ title, description, tone })` after Save/Delete/etc.
- **Shared feature pieces**: `OrderTicketModal` (`features/trading`), `AccountListView` + `Avatar` (`features/users`).

## Keyboard & focus (required everywhere)
- Built in: Modal traps Tab/Shift+Tab and restores focus to the opener; dropdowns/pickers close on Tab or Esc and return focus to their field; Tabs move with ←/→/Home/End; a global focus ring shows on keyboard focus; "Skip to content" link in the shell.
- Custom dialogs/drawers/panels: use `useFocusTrap(ref, open)` from `@/components/ui`.
- Put `data-autofocus` on the field that should get focus first: works in Modals and on pages (the shell focuses it after navigation on desktop). Every kit control (Input, Select, MultiSelect, all pickers) accepts it.
- `Switch` without a visible label needs `aria-label`. Wrap an area in `.light` or `.dark` to force its colours (theme previews).
- Fast data-entry forms (order entry, cash entry, JV): add `onKeyDown={enterToNextField}` on the form container so Enter jumps to the next field.
- Keep DOM order = visual order; never use positive `tabIndex`; don't remove focus outlines without a replacement.

## Loading (component-level only)
Never a full-page loader. Only the busy section shows loading; the rest stays usable; no layout shift.
- `useInitialLoad(ms)`: first-load flag → `DataTable loading="skeleton"`, `StatCard loading`, skeleton cards (`SkeletonBlock`).
- `useSimulatedAction(ms)`: one per section/action → `{ pending, run(fn) }`. Validate first, then `run(() => commit())`; toast inside `fn`.
- Wire it to: `DataTable loading={pending}` (dims rows + progress bar), `Card loading` (overlay on that card), `Button loading`, `FilterBar searching`, `RefreshButton spinning` for widget refresh.

## Transitions
- Pages fade/rise in via `app/(app)/template.tsx` (shell stays still).
- Tab content: always wrap in `<TabPanel value={tab}>`; list/table view switches: `<div key={view} className="animate-rise-in">`.
- Lists that appear: `animate-rise-in` with a small stagger (`style={{ animationDelay: i * 30ms }}`, capped).
- Entrance animations must not leave a transform behind (they use `backwards` fill) so `position: fixed` children (fullscreen chart) keep working.
- Timing: 150–300 ms, ease `cubic-bezier(0.16,1,0.3,1)`; no bounce.

## Behaviour
- Every action gives feedback: toast, modal, or visible state change. Buttons work on local state.
- Motion is built into the kit (modals, popovers, tabs, toasts, switches). For lists/sections that appear, use `animate-rise-in` / `animate-fade-in`; for show/hide of a block use `<div className="reveal" data-open={open}><div>…</div></div>`.
- Responsive: mobile first. Grids `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3/4`; tables scroll horizontally; action rows wrap.
- Accessibility: buttons have text or `aria-label`; inputs have a `Field` label.

## Checks
`npx tsc --noEmit` and `npx eslint <your files>` must be clean (React 19 lint: no setState directly inside useEffect – derive state, use keys, or event handlers).

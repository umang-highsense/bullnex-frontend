"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "./choice";
import { Input } from "./input";
import { Select } from "./select";
import { EmptyState } from "./states";
import { LoadingOverlay, TableSkeleton, TopProgress } from "./loading";

export interface Column<T> {
  /** Unique id; also the default property read from the row. */
  key: string;
  header: React.ReactNode;
  /** Custom cell renderer. Default: String(row[key]). */
  cell?: (row: T, index: number) => React.ReactNode;
  /** Value used for sorting and search. Default: row[key]. */
  accessor?: (row: T) => string | number;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
}

export type SortState = { key: string; dir: "asc" | "desc" } | null;

/** Server mode: search, sort and pagination happen in the API; the table only shows `data` (one page). */
export interface ServerTable {
  total: number;
  page: number;
  limit: number;
  search: string;
  sort?: SortState;
  /** Changes when filters change, so the rows animate in again. */
  filtersKey?: string;
  onSearch: (search: string) => void;
  onPage: (page: number) => void;
  onLimit: (limit: number) => void;
  onSort?: (sort: SortState) => void;
}

const SEARCH_DEBOUNCE_MS = 350;

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string | number;

  /** Card title above the table. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Controls on the right of the toolbar (export, add, filters...). */
  actions?: React.ReactNode;

  /** Show the search box (searches every column's accessor value). */
  searchable?: boolean;
  searchPlaceholder?: string;

  /** Rows per page; false disables pagination. */
  pageSize?: number | false;
  pageSizeOptions?: number[];

  /** Row selection with checkboxes. */
  selectable?: boolean;
  selected?: (string | number)[];
  onSelectedChange?: (keys: (string | number)[]) => void;

  /** Extra row at the bottom, e.g. totals. Receives the filtered rows. */
  footer?: (rows: T[]) => React.ReactNode;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Render without the card frame (when already inside a Card). */
  bare?: boolean;
  /**
   * Table-level loading. With no rows yet: skeleton rows. With rows: they stay
   * in place, dimmed, with a progress bar (no layout shift).
   * "skeleton": always show skeleton rows (first load of a screen).
   */
  loading?: boolean | "skeleton";
  className?: string;
  /** Search, sort and pagination in the API (see ServerTable). */
  server?: ServerTable;
}

const alignClass = { left: "text-left", center: "text-center", right: "text-right" };
const SERVER_PAGE_SIZES = [5, 10, 25, 50, 100];

function readValue<T>(row: T, col: Column<T>): string | number {
  if (col.accessor) return col.accessor(row);
  const v = (row as Record<string, unknown>)[col.key];
  return typeof v === "number" ? v : v == null ? "" : String(v);
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  title,
  description,
  actions,
  searchable = true,
  searchPlaceholder = "Search...",
  pageSize = 10,
  pageSizeOptions = [5, 10, 25, 50],
  selectable,
  selected = [],
  onSelectedChange,
  footer,
  onRowClick,
  rowClassName,
  emptyTitle,
  emptyDescription,
  bare,
  loading,
  className,
  server,
}: DataTableProps<T>) {
  const skeleton = loading === "skeleton";
  const [query, setQuery] = useState(server?.search ?? "");
  const [localSort, setLocalSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const [localPerPage, setPerPage] = useState(pageSize || data.length || 10);
  const sort = server ? (server.sort ?? null) : localSort;
  const perPage = server ? server.limit : localPerPage;

  // Server mode: send the search to the API once typing pauses.
  const onServerSearch = server?.onSearch;
  const serverSearch = server?.search;
  useEffect(() => {
    if (!onServerSearch || query.trim() === (serverSearch ?? "")) return;
    const t = window.setTimeout(() => onServerSearch(query.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [query, onServerSearch, serverSearch]);

  const filtered = useMemo(() => {
    let rows = data;
    if (server) return rows;
    if (query) {
      const q = query.toLowerCase();
      rows = rows.filter((r) => columns.some((c) => String(readValue(r, c)).toLowerCase().includes(q)));
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        rows = [...rows].sort((a, b) => {
          const va = readValue(a, col);
          const vb = readValue(b, col);
          const cmp =
            typeof va === "number" && typeof vb === "number"
              ? va - vb
              : String(va).localeCompare(String(vb), undefined, { numeric: true });
          return sort.dir === "asc" ? cmp : -cmp;
        });
      }
    }
    return rows;
  }, [data, columns, query, sort, server]);

  const paginated = !!server || pageSize !== false;
  const total = server ? server.total : filtered.length;
  const totalPages = paginated ? Math.max(1, Math.ceil(total / perPage)) : 1;
  const current = server ? server.page : Math.min(page, totalPages);
  const visible = server ? data : paginated ? filtered.slice((current - 1) * perPage, current * perPage) : filtered;
  const goToPage = (p: number) => (server ? server.onPage(p) : setPage(p));

  const visibleKeys = visible.map((r, i) => rowKey(r, i));
  const allVisibleSelected = visibleKeys.length > 0 && visibleKeys.every((k) => selected.includes(k));

  function toggleSort(key: string) {
    const next: SortState = !sort || sort.key !== key ? { key, dir: "asc" } : sort.dir === "asc" ? { key, dir: "desc" } : null;
    if (server) server.onSort?.(next);
    else setLocalSort(next);
  }

  const showToolbar = title || description || actions || searchable;

  const content = (
    <>
      {showToolbar && (
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          {(title || description) && (
            <div className="min-w-0">
              {title && <h3 className="text-base font-semibold text-fg">{title}</h3>}
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
          )}
          <div className={cn("flex flex-col gap-2 sm:flex-row sm:items-center", !(title || description) && "w-full sm:justify-between")}>
            {searchable && (
              <div className="w-full sm:w-64">
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (!server) setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  leftIcon={<Search />}
                  aria-label="Search table"
                />
              </div>
            )}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </div>
      )}

      <div className="relative overflow-x-auto" aria-busy={loading ? true : undefined}>
        <TopProgress show={!!loading} />
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-subtle/70">
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    aria-label="Select all rows"
                    checked={allVisibleSelected}
                    onCheckedChange={(c) =>
                      onSelectedChange?.(
                        c
                          ? Array.from(new Set([...selected, ...visibleKeys]))
                          : selected.filter((k) => !visibleKeys.includes(k)),
                      )
                    }
                  />
                </th>
              )}
              {columns.map((col) => {
                const sorted = sort?.key === col.key ? sort.dir : null;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      "whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted",
                      alignClass[col.align ?? "left"],
                      col.headerClassName,
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 uppercase hover:text-fg",
                          col.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {col.header}
                        {sorted === "asc" ? (
                          <ArrowUp className="size-3.5" />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ChevronsUpDown className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody
            hidden={skeleton}
            key={server ? `${current}-${perPage}-${server.search}-${sort?.key}-${sort?.dir}-${server.filtersKey ?? ""}` : `${current}-${perPage}-${query}`}
            className={cn(
              "divide-y divide-line transition-[opacity,filter] duration-200",
              server ? "animate-rise-in" : "animate-fade-in",
              loading && !skeleton && visible.length > 0 && (server ? "opacity-30 blur-[1px]" : "opacity-50"),
            )}
          >
            {visible.map((row, i) => {
              const key = rowKey(row, i);
              const isSelected = selected.includes(key);
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "transition-colors hover:bg-subtle/60",
                    onRowClick && "cursor-pointer",
                    isSelected && "bg-primary-soft/60",
                    rowClassName?.(row),
                  )}
                >
                  {selectable && (
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label="Select row"
                        checked={isSelected}
                        onCheckedChange={(c) =>
                          onSelectedChange?.(c ? [...selected, key] : selected.filter((k) => k !== key))
                        }
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "whitespace-nowrap px-4 py-3 text-fg tabular-nums",
                        alignClass[col.align ?? "left"],
                        col.className,
                      )}
                    >
                      {col.cell ? col.cell(row, (current - 1) * perPage + i) : String(readValue(row, col))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          {footer && total > 0 && !skeleton && (
            <tfoot className="border-t-2 border-line bg-subtle/70 font-semibold">{footer(filtered)}</tfoot>
          )}
        </table>
        {loading && (skeleton || visible.length === 0) && (
          <TableSkeleton rows={Math.max(3, Math.min(perPage, visible.length || 5, 8))} cols={Math.min(columns.length, 6)} />
        )}
        {!loading && visible.length === 0 && <EmptyState title={emptyTitle} description={emptyDescription} />}
        {loading && !skeleton && visible.length > 0 && <LoadingOverlay show className="bg-transparent backdrop-blur-0" />}
      </div>

      {paginated && total > 0 && (
        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <Select
              size="sm"
              className="w-[72px]"
              aria-label="Rows per page"
              options={(server ? SERVER_PAGE_SIZES : pageSizeOptions).map(String)}
              value={String(perPage)}
              onChange={(v) => {
                if (server) server.onLimit(Number(v));
                else {
                  setPerPage(Number(v));
                  setPage(1);
                }
              }}
            />
            <span className="tabular-nums">
              {(current - 1) * perPage + 1}–{Math.min(current * perPage, total)} of {total}
            </span>
          </div>
          <Pagination page={current} totalPages={totalPages} onPage={goToPage} />
        </div>
      )}
    </>
  );

  if (bare) return <div className={className}>{content}</div>;
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-surface shadow-card", className)}>
      {content}
    </div>
  );
}

function pageList(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  const btn =
    "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition-colors disabled:opacity-40 disabled:pointer-events-none";
  return (
    <nav className="flex items-center gap-1" aria-label="Pagination">
      <button type="button" className={cn(btn, "hover:bg-subtle")} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {pageList(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-faint">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onPage(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(btn, "tabular-nums", p === page ? "bg-primary text-primary-fg" : "text-fg hover:bg-subtle")}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className={cn(btn, "hover:bg-subtle")} onClick={() => onPage(page + 1)} disabled={page >= totalPages} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

/** Helper for footer rows: <TotalsRow cells={["Total", "", fmt(sum)]} /> aligned to columns. */
export function TotalsRow({
  cells,
  aligns,
  leadingEmpty = 0,
}: {
  cells: React.ReactNode[];
  aligns?: ("left" | "center" | "right")[];
  /** Extra empty cells at the start (e.g. 1 when the table is selectable). */
  leadingEmpty?: number;
}) {
  return (
    <tr>
      {Array.from({ length: leadingEmpty }).map((_, i) => (
        <td key={`e${i}`} />
      ))}
      {cells.map((c, i) => (
        <td key={i} className={cn("whitespace-nowrap px-4 py-3 text-fg tabular-nums", alignClass[aligns?.[i] ?? "left"])}>
          {c}
        </td>
      ))}
    </tr>
  );
}

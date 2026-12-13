"use client";

import { useMemo, useState } from "react";
import { Check, ListPlus, Plus, Search } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, Modal, Tabs } from "@/components/ui";
import { SEGMENTS, type Script, type Segment } from "@/lib/mock/common";
import { scriptsBySegment } from "@/lib/mock/trading";
import { cn, formatPercent, pnlClass } from "@/lib/utils";
import { fmtPrice } from "./format";

/**
 * "Script List" picker: browse a segment's contracts, search, add one at a time
 * (already-watched scripts are marked instead of duplicated) or ask to add all.
 */
export function AddScriptModal({
  open,
  onClose,
  segment,
  onSegmentChange,
  watched,
  onAdd,
  onAddAll,
  addingSymbol = null,
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  segment: Segment;
  onSegmentChange: (segment: Segment) => void;
  /** Symbols already in the watchlist. */
  watched: Set<string>;
  onAdd: (script: Script) => void;
  /** Ask the parent to confirm adding every script of the segment. */
  onAddAll: (segment: Segment) => void;
  /** Script currently being added (its Add button shows a spinner). */
  addingSymbol?: string | null;
  /** A watchlist change is in progress: other Add buttons wait. */
  busy?: boolean;
}) {
  const [query, setQuery] = useState("");

  const all = useMemo(() => scriptsBySegment(segment), [segment]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? all.filter((s) => s.symbol.toLowerCase().includes(q) || s.expiry.toLowerCase().includes(q)) : all;
  }, [all, query]);
  const newCount = all.filter((s) => !watched.has(s.symbol)).length;

  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="Add Script"
      description="Pick contracts to add to the watchlist."
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Done
          </Button>
          <Button variant="secondary" disabled={newCount === 0 || busy} onClick={() => onAddAll(segment)}>
            <ListPlus />
            Add All {segment} ({newCount})
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Tabs
          variant="pill"
          value={segment}
          onChange={(v) => onSegmentChange(v as Segment)}
          items={SEGMENTS.map((s) => ({ value: s, label: s }))}
        />
        <Field label="Search script" htmlFor="add-script-search">
          <Input
            id="add-script-search"
            data-autofocus
            placeholder="Symbol or expiry..."
            leftIcon={<Search />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </Field>

        {list.length === 0 ? (
          <EmptyState title="No matching scripts" description="Try another symbol or segment." className="py-8" />
        ) : (
          <ul key={segment} className="animate-rise-in max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {list.map((s) => {
              const added = watched.has(s.symbol);
              return (
                <li key={s.symbol} className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-subtle/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-fg">{s.symbol}</p>
                    <p className="text-xs text-muted">
                      {s.expiry} · Lot {s.lotSize}
                    </p>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    <p className="font-medium text-fg">{fmtPrice(s.ltp)}</p>
                    <p className={cn("text-xs", pnlClass(s.change))}>{formatPercent(s.change)}</p>
                  </div>
                  {added ? (
                    <Badge tone="success" className="w-20 justify-center">
                      <Check className="size-3" />
                      Added
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-20"
                      loading={addingSymbol === s.symbol}
                      disabled={busy}
                      onClick={() => onAdd(s)}
                    >
                      {addingSymbol !== s.symbol && <Plus />}
                      Add
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}

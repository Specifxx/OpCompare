"use client";

import { createContext, useContext, useId, type ReactNode } from "react";
import { applyFilter, folds, type FilterableRow, type OpenRange, type RowFilter, type Shown } from "@/lib/row-filter";
import { RowFold, RowTools, useAnchor, useRowFilter } from "./RowFilter";

// The price board's fold (owner, 2026-12-09; lib/row-filter.ts). PriceBoardView is a server-safe component that only draws, so the
// fold lives here: this provider wraps the board's list, works out which store rows the visitor's filter leaves out, and hides them
// with one CSS rule on their `data-r` index. Every row stays in the HTML (Google's spam update runs 8-22 Dec, and the page's Product
// markup counts the offers); the tools bar and the "Show all" line are slots inside and under the list, sharing this state. Both
// carry `f1-rest`: the f1 fold arm (lib/fold-test.ts) keeps them closed with the stores until the visitor opens the board.

interface Fold {
  view: Shown<unknown>;
  filter: RowFilter;
  setFilter: (f: RowFilter) => void;
  expanded: boolean;
  setExpanded: (on: boolean) => void;
  anchor: ReturnType<typeof useAnchor>;
  total: number;
  range: OpenRange | null;
}

const FoldContext = createContext<Fold | null>(null);

export function RowFoldBoard({ rows, range, children }: { rows: FilterableRow[]; range: OpenRange | null; children: ReactNode }) {
  const { filter, setFilter, expanded, setExpanded } = useRowFilter();
  const anchor = useAnchor();
  // An attribute value that needs no quotes: React escapes quotes inside <style> text, which would break the rule.
  const uid = `f${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!folds(rows.length)) return <>{children}</>;
  const indexed = rows.map((r, i) => ({ ...r, i }));
  const view = applyFilter(indexed, filter, expanded);
  const shown = new Set(view.shown.map((r) => r.i));
  const hidden = indexed.filter((r) => !shown.has(r.i)).map((r) => `[data-fold=${uid}] [data-r='${r.i}']`);
  return (
    <FoldContext.Provider value={{ view, filter, setFilter, expanded, setExpanded, anchor, total: rows.length, range }}>
      <div data-fold={uid}>
        {/* Only digits and the id go into this rule: nothing a visitor types reaches it. */}
        {hidden.length ? <style dangerouslySetInnerHTML={{ __html: `${hidden.join(",")}{display:none!important}` }} /> : null}
        {children}
      </div>
    </FoldContext.Provider>
  );
}

/** The tools bar, inside the list right under the pinned rows (an <li>). Nothing when the board does not fold. */
export function RowFoldTools() {
  const f = useContext(FoldContext);
  if (!f) return null;
  return (
    <li className="f1-rest list-none p-0">
      <div ref={f.anchor}>
        <RowTools filter={f.filter} setFilter={f.setFilter} view={f.view} total={f.total} preorder={false} range={f.range} stockChip={false} />
      </div>
    </li>
  );
}

/** "Show all N" / "Show fewer" / "No store matches", under the list. */
export function RowFoldLine() {
  const f = useContext(FoldContext);
  if (!f) return null;
  return (
    <div className="f1-rest border-t border-ink-800">
      <RowFold view={f.view} filter={f.filter} setFilter={f.setFilter} expanded={f.expanded} setExpanded={f.setExpanded} preorder={false} anchor={f.anchor} />
    </div>
  );
}

"use client";
import * as React from "react";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { cn } from "@/lib/utils/cn";
import { EmptyState } from "./empty-state";

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  onRowClick?: (row: T) => void;
  pageSize?: number;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  initialSorting?: SortingState;
  className?: string;
  rowClassName?: (row: T) => string | undefined;
  getRowId?: (row: T) => string;
  dense?: boolean;
}

export function DataTable<T>({ data, columns, onRowClick, pageSize = 12, loading, emptyTitle = "Sem resultados", emptyDescription = "Ajuste os filtros ou a pesquisa.", emptyIcon, initialSorting = [], className, rowClassName, getRowId, dense }: DataTableProps<T>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize });
  const table = useReactTable({
    data, columns, state: { sorting, pagination }, onSortingChange: setSorting, onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    getRowId, autoResetPageIndex: false,
  });
  React.useEffect(() => { setPagination((p) => ({ ...p, pageIndex: 0 })); }, [data.length]);
  const total = data.length;
  const { pageIndex } = pagination;
  const from = total === 0 ? 0 : pageIndex * pagination.pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pagination.pageSize);

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card shadow-card", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border bg-muted/50">
                {hg.headers.map((h) => {
                  const canSort = h.column.getCanSort();
                  const dir = h.column.getIsSorted();
                  return (
                    <th key={h.id} scope="col" className={cn("whitespace-nowrap px-3 text-left text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground first:pl-4 last:pr-4", dense ? "py-2" : "py-2.5")} style={{ width: h.getSize() !== 150 ? h.getSize() : undefined }} aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}>
                      {h.isPlaceholder ? null : canSort ? (
                        <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {dir === "asc" ? <ArrowUp className="size-3" /> : dir === "desc" ? <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-40" />}
                        </button>
                      ) : flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {columns.map((_, j) => <td key={j} className="px-3 py-3.5 first:pl-4"><Skeleton className="h-3.5 w-[70%]" /></td>)}
                  </tr>
                ))
              : table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn("group border-b border-border transition-colors last:border-0", onRowClick && "cursor-pointer hover:bg-accent/40", rowClassName?.(row.original))}
                    onClick={(e) => {
                      if (!onRowClick) return;
                      const t = e.target as HTMLElement;
                      if (t.closest("button,a,input,[role=menuitem],[data-no-row-click]")) return;
                      onRowClick(row.original);
                    }}
                    onKeyDown={(e) => { if (onRowClick && e.key === "Enter" && e.target === e.currentTarget) onRowClick(row.original); }}
                    tabIndex={onRowClick ? 0 : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className={cn("px-3 align-middle first:pl-4 last:pr-4", dense ? "py-2" : "py-2.5")}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && total === 0 && <EmptyState icon={emptyIcon ?? <Inbox />} title={emptyTitle} description={emptyDescription} compact />}
      </div>
      {total > 0 && (
        <div className="flex flex-col items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex-row">
          <span>A mostrar <strong className="text-foreground">{from}–{to}</strong> de <strong className="text-foreground">{total}</strong> registos</span>
          <div className="flex items-center gap-2">
            <label className="hidden items-center gap-1.5 sm:flex">
              Linhas
              <NativeSelect className="h-7 w-[68px] text-xs" value={pagination.pageSize} onChange={(e) => setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })} aria-label="Linhas por página">
                {[10, 12, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </NativeSelect>
            </label>
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Página anterior"><ChevronLeft /></Button>
            <span className="tabular-nums">{pageIndex + 1} / {Math.max(1, table.getPageCount())}</span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Página seguinte"><ChevronRight /></Button>
          </div>
        </div>
      )}
    </div>
  );
}

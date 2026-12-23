'use client';

import * as React from 'react';
import {
  ColumnDef,
  OnChangeFn,
  PaginationState,
  SortingState,
  Table as TanstackTable,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Checkbox } from '@potta/components/shadcn/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@potta/components/ui/table';
import { CellSkeleton, skeletonKind } from './loaders';
import { DataTablePagination } from '@potta/components/ui/data-table-pagination';
import { DataTableViewOptions } from '@potta/components/ui/data-table-view-options';
import { cn } from '@potta/lib/utils';
import { ArrowDown, ArrowUp } from 'lucide-react';

const STORAGE_PREFIX = 'potta-dt-visibility:';

function loadVisibility(storageKey?: string): VisibilityState {
  if (!storageKey || typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${storageKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as VisibilityState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveVisibility(storageKey: string | undefined, state: VisibilityState) {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${storageKey}`, JSON.stringify(state));
  } catch {
    /* ignore quota / private mode */
  }
}

interface DataTableProps<TData> {
  columns?: ColumnDef<TData>[];
  column?: ColumnDef<TData>[];
  data: TData[];
  isLoading?: boolean;
  loading?: boolean;
  progressComponent?: React.ReactNode;
  onRowClick?: (row: TData) => void;
  pageSize?: number;
  pageSizeOptions?: number[];
  showPagination?: boolean;
  className?: string;
  withRowSelection?: boolean;
  /** Leading `#` index column. Default true. */
  withRowNumbers?: boolean;
  /** Server-side: omit client page slicing; use pageCount + controlled pagination. */
  manualPagination?: boolean;
  pageCount?: number;
  pagination?: PaginationState;
  onPaginationChange?: OnChangeFn<PaginationState>;
  /** Total rows on server (for pagination footer when manualPagination). */
  totalRows?: number;
  /** Server-side sorting: skip client getSortedRowModel; parent owns sort state. */
  manualSorting?: boolean;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  /** Called with the selected rows whenever the selection changes. */
  onSelectionChange?: (rows: TData[]) => void;
  /** Extra content rendered to the left of the Columns toggle. */
  toolbar?: React.ReactNode;
  /**
   * Show Columns toggle in DataTable's own toolbar row.
   * Prefer false + `useDataTableHandle` so Columns sits in ListToolbar with Export/CTA.
   * Default false to avoid a second toolbar row.
   */
  showViewOptions?: boolean;
  /** Persist column visibility under this key in localStorage. */
  storageKey?: string;
  /**
   * Receives the table instance on mount and whenever column visibility changes, so a parent
   * can render `<DataTableViewOptions />` inside its own toolbar (pair with `showViewOptions={false}`).
   * Prefer `useDataTableHandle()` to wire this up.
   */
  onTableChange?: (table: TanstackTable<TData>) => void;
  /** Body message when there are zero rows (headers still show). */
  emptyMessage?: string;
}

/** Shared width for the select checkbox column and the actions (⋮) column. */
const ICON_COL =
  'w-12 min-w-12 max-w-12 px-2 text-center [&:has([role=checkbox])]:pr-2';

/** Lifts the DataTable instance into the parent so Columns can live in a shared ListToolbar. */
export function useDataTableHandle<TData>() {
  const [handle, setHandle] = React.useState<{ table: TanstackTable<TData> } | null>(null);
  const onTableChange = React.useCallback(
    (table: TanstackTable<TData>) => setHandle({ table }),
    [],
  );
  return { table: handle?.table ?? null, onTableChange };
}

export function DataTable<TData>({
  columns = [],
  column,
  data,
  isLoading,
  loading,
  progressComponent,
  onRowClick,
  pageSize = 10,
  pageSizeOptions = [5, 10, 20, 50, 100],
  showPagination = true,
  className,
  withRowSelection = true,
  withRowNumbers = true,
  manualPagination = false,
  pageCount,
  pagination: controlledPagination,
  onPaginationChange: controlledOnPaginationChange,
  totalRows: serverTotalRows,
  manualSorting = false,
  sorting: controlledSorting,
  onSortingChange: controlledOnSortingChange,
  onSelectionChange,
  toolbar,
  showViewOptions = false,
  storageKey,
  onTableChange,
  emptyMessage = 'No results.',
}: DataTableProps<TData>) {
  const [internalSorting, setInternalSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(() => loadVisibility(storageKey));
  const [internalPagination, setInternalPagination] =
    React.useState<PaginationState>({
      pageIndex: 0,
      pageSize,
    });

  const sorting = controlledSorting ?? internalSorting;
  const onSortingChange = controlledOnSortingChange ?? setInternalSorting;
  const pagination = controlledPagination ?? internalPagination;
  const onPaginationChange =
    controlledOnPaginationChange ?? setInternalPagination;

  React.useEffect(() => {
    if (!controlledPagination) {
      setInternalPagination((prev) =>
        prev.pageSize === pageSize ? prev : { ...prev, pageSize }
      );
    }
  }, [pageSize, controlledPagination]);

  React.useEffect(() => {
    if (storageKey) {
      setColumnVisibility(loadVisibility(storageKey));
    }
  }, [storageKey]);

  const handleColumnVisibilityChange: OnChangeFn<VisibilityState> =
    React.useCallback(
      (updater) => {
        setColumnVisibility((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater;
          saveVisibility(storageKey, next);
          return next;
        });
      },
      [storageKey],
    );

  const resolvedColumns = React.useMemo(() => {
    const baseColumns = (column ?? columns).map((col) => {
      const id = (col as { id?: string }).id;
      if (id !== 'actions') return col;
      return { ...col, size: 48, maxSize: 48, minSize: 48 };
    });

    const leading: ColumnDef<TData>[] = [];

    if (withRowSelection) {
      leading.push({
        id: 'select',
        size: 48,
        maxSize: 48,
        minSize: 48,
        header: ({ table: tbl }) => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={
                tbl.getIsAllPageRowsSelected() ||
                (tbl.getIsSomePageRowsSelected() && 'indeterminate')
              }
              onCheckedChange={(value) => tbl.toggleAllPageRowsSelected(!!value)}
              aria-label="Select all rows"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(value) => row.toggleSelected(!!value)}
              aria-label="Select row"
              onClick={(event) => event.stopPropagation()}
            />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
      });
    }

    if (withRowNumbers) {
      leading.push({
        id: 'rowNumber',
        size: 48,
        maxSize: 48,
        minSize: 48,
        header: () => <span className="tabular-nums">#</span>,
        cell: ({ row, table: tbl }) => {
          const { pageIndex, pageSize: ps } = tbl.getState().pagination;
          return (
            <span className="tabular-nums text-muted-foreground">
              {pageIndex * ps + row.index + 1}
            </span>
          );
        },
        enableSorting: false,
        enableHiding: false,
      });
    }

    return [...leading, ...baseColumns];
  }, [column, columns, withRowSelection, withRowNumbers]);

  const iconColIds = React.useMemo(
    () => new Set(['select', 'actions', 'rowNumber']),
    [],
  );

  const table = useReactTable({
    data: data ?? [],
    columns: resolvedColumns,
    getCoreRowModel: getCoreRowModel(),
    ...(manualPagination
      ? {
          manualPagination: true,
          pageCount: pageCount ?? -1,
        }
      : { getPaginationRowModel: getPaginationRowModel() }),
    ...(manualSorting ? { manualSorting: true } : { getSortedRowModel: getSortedRowModel() }),
    onSortingChange,
    onPaginationChange,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: handleColumnVisibilityChange,
    enableRowSelection: withRowSelection,
    state: {
      sorting,
      rowSelection,
      columnVisibility,
      pagination,
    },
    initialState: {
      pagination: {
        pageSize,
      },
    },
  });

  const onSelectionChangeRef = React.useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  React.useEffect(() => {
    onSelectionChangeRef.current?.(table.getSelectedRowModel().rows.map((r) => r.original));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowSelection, data]);

  const onTableChangeRef = React.useRef(onTableChange);
  onTableChangeRef.current = onTableChange;
  React.useEffect(() => {
    onTableChangeRef.current?.(table);
  }, [table, columnVisibility]);

  const tableLoading = isLoading || loading;
  const showToolbar =
    Boolean(toolbar) ||
    (showViewOptions && table.getAllColumns().some((c) => c.getCanHide()));
  const skeletonRows = Math.min(pageSize || 8, 10);
  const colCount = Math.max(resolvedColumns.length, 1);

  return (
    <div className={cn('mt-4 flex w-full flex-col gap-2', className)}>
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
          {toolbar}
          {showViewOptions && <DataTableViewOptions table={table} />}
        </div>
      )}
      <div aria-busy={tableLoading} className="flex flex-col overflow-hidden rounded-[2px] border border-[#EEEEEE] bg-white">
        {tableLoading ? <span role="status" className="sr-only">Loading…</span> : null}
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-t-0 border-b border-[#EEEEEE] bg-table-head hover:bg-table-head"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={
                      iconColIds.has(header.column.id)
                        ? { width: 48, minWidth: 48, maxWidth: 48 }
                        : undefined
                    }
                    className={cn(
                      'h-12 bg-table-head px-4 text-sm font-normal tracking-normal text-black',
                      header.column.getCanSort() && 'cursor-pointer select-none',
                      iconColIds.has(header.column.id) && ICON_COL,
                    )}
                    onClick={tableLoading ? undefined : header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1.5">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                      {!tableLoading && header.column.getIsSorted() === 'asc' && (
                        <ArrowUp className="size-3.5 text-muted-foreground" />
                      )}
                      {!tableLoading && header.column.getIsSorted() === 'desc' && (
                        <ArrowDown className="size-3.5 text-muted-foreground" />
                      )}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {tableLoading ? (
              progressComponent ? (
                <TableRow>
                  <TableCell colSpan={colCount} className="p-0">
                    {progressComponent}
                  </TableCell>
                </TableRow>
              ) : (
                Array.from({ length: skeletonRows }).map((_, r) => (
                  <TableRow
                    key={`sk-${r}`}
                    aria-hidden
                    className="h-16 border-0 border-b border-[#EEEEEE] last:border-b-0 hover:bg-transparent"
                  >
                    {table.getVisibleLeafColumns().map((col, c) => (
                      <TableCell
                        key={col.id}
                        className={cn('px-4 py-3', iconColIds.has(col.id) && ICON_COL)}
                      >
                        <CellSkeleton kind={skeletonKind(col.id, col.columnDef.header)} row={r + c} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? 'selected' : undefined}
                  className={cn(
                    'border-0 border-b border-[#EEEEEE] transition-colors last:border-b-0 hover:bg-black/[0.02]',
                    onRowClick && 'cursor-pointer',
                    row.getIsSelected() && 'bg-muted hover:bg-muted'
                  )}
                  onClick={(event) => {
                    // A click in a menu or box opened from this row reaches the row too, and so does
                    // one on its own buttons. Neither is a click on the row.
                    const target = event.target as Element;
                    if (!event.currentTarget.contains(target) || target.closest('button, a, input, label')) return;
                    onRowClick?.(row.original);
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      style={
                        iconColIds.has(cell.column.id)
                          ? { width: 48, minWidth: 48, maxWidth: 48 }
                          : undefined
                      }
                      className={cn(
                        'px-4 py-3 text-sm',
                        iconColIds.has(cell.column.id) && ICON_COL,
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={colCount}
                  className="h-24 text-center text-sm font-normal text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {!tableLoading && showPagination ? (
            <DataTablePagination
              table={table}
              pageSizeOptions={pageSizeOptions}
              totalRowsOverride={
                manualPagination ? serverTotalRows : undefined
              }
            />
          ) : null}
      </div>
    </div>
  );
}

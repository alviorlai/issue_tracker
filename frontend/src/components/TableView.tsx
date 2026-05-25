import { useMemo, useState } from "react";
import {
  ColumnDef,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, Columns3 } from "lucide-react";
import { Issue } from "../api";
import { formatDate, getDisplayStatus } from "../lib/issueUtils";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { IssueStatusBadge, PriorityBadge } from "./ui/badge";

function TableView({ issues, loading, onSelectIssue }: { issues: Issue[]; loading: boolean; onSelectIssue: (issue: Issue) => void }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "due_date", desc: false }]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    category: false,
    note: false,
    created_date: false,
    closed_date: false,
  });
  const [showColumns, setShowColumns] = useState(false);

  const columns = useMemo<ColumnDef<Issue>[]>(
    () => [
      { accessorKey: "issue_id", header: "ID", cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.issue_id}</span> },
      { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
      { accessorKey: "customer", header: "Customer" },
      { accessorKey: "project", header: "Project" },
      { accessorKey: "category", header: "Category" },
      {
        accessorKey: "status",
        header: ({ column }) => <SortHeader label="Status" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        sortingFn: (a, b) => rankStatus(getDisplayStatus(a.original)) - rankStatus(getDisplayStatus(b.original)),
        cell: ({ row }) => <IssueStatusBadge issue={row.original} />,
      },
      {
        accessorKey: "priority",
        header: ({ column }) => <SortHeader label="Priority" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        sortingFn: (a, b) => rankPriority(a.original.priority) - rankPriority(b.original.priority),
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
      },
      { accessorKey: "owner", header: "Owner" },
      {
        accessorKey: "due_date",
        header: ({ column }) => <SortHeader label="Due" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        cell: ({ row }) => formatDate(row.original.due_date, { month: "short", day: "numeric" }),
      },
      {
        accessorKey: "progress",
        header: "Progress",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-slate-700" style={{ width: `${row.original.progress ?? 0}%` }} />
            </div>
            <span className="text-xs text-muted-foreground">{row.original.progress ?? 0}%</span>
          </div>
        ),
      },
      { accessorKey: "created_date", header: "Created", cell: ({ row }) => formatDate(row.original.created_date, { month: "short", day: "numeric" }) },
      { accessorKey: "closed_date", header: "Closed", cell: ({ row }) => formatDate(row.original.closed_date, { month: "short", day: "numeric" }) },
      {
        accessorKey: "last_update",
        header: ({ column }) => <SortHeader label="Updated" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        cell: ({ row }) => formatDate(row.original.last_update, { month: "short", day: "numeric" }),
      },
      { accessorKey: "note", header: "Note" },
    ],
    [],
  );

  const table = useReactTable({
    data: issues,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Table</h2>
            <p className="text-sm text-muted-foreground">{issues.length} rows</p>
          </div>
          <div className="relative">
            <Button variant="outline" onClick={() => setShowColumns((value) => !value)}>
              <Columns3 size={16} />
              Columns
            </Button>
            {showColumns && (
              <div className="absolute right-0 z-10 mt-2 grid w-48 gap-2 rounded-md border bg-card p-3 text-sm shadow-lg">
                {table.getAllLeafColumns().map((column) => (
                  <label key={column.id} className="flex items-center gap-2">
                    <input type="checkbox" checked={column.getIsVisible()} onChange={column.getToggleVisibilityHandler()} />
                    {column.id.replace(/_/g, " ")}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[1060px] border-collapse text-sm">
            <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-3 py-2 text-left font-medium">
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td className="px-3 py-8 text-center text-muted-foreground" colSpan={table.getVisibleLeafColumns().length}>
                    Loading issues...
                  </td>
                </tr>
              )}
              {!loading &&
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "cursor-pointer border-t bg-card transition-colors hover:bg-muted/60",
                      getDisplayStatus(row.original) === "Delay" && "bg-red-50/50 hover:bg-red-50",
                    )}
                    onClick={() => onSelectIssue(row.original)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              {!loading && table.getRowModel().rows.length === 0 && (
                <tr>
                  <td className="px-3 py-8 text-center text-muted-foreground" colSpan={table.getVisibleLeafColumns().length}>
                    No issues match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function SortHeader({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="inline-flex items-center gap-1" onClick={onClick}>
      {label}
      <ArrowUpDown size={12} />
    </button>
  );
}

function rankPriority(priority: Issue["priority"]) {
  const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  return priority ? rank[priority] : 99;
}

function rankStatus(status: ReturnType<typeof getDisplayStatus>) {
  const rank = { Delay: 0, Blocked: 1, Open: 2, Pending: 3, "In Progress": 4, Closed: 5 };
  return status ? rank[status] : 99;
}

export default TableView;

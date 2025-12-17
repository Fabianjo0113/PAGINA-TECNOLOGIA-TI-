
"use client"

import { type Table } from "@tanstack/react-table"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>
  columnNames?: Record<string, string>;
}

export function DataTableViewOptions<TData>({
  table,
  columnNames = {},
}: DataTableViewOptionsProps<TData>) {
  return (
    <div className="p-4 bg-gray-50 border rounded-xl">
        <h4 className="text-sm font-bold mb-2">Seleccionar campos para mostrar:</h4>
        <div className="flex flex-wrap gap-2">
            {table
            .getAllColumns()
            .filter(
                (column) =>
                typeof column.accessorFn !== "undefined" && column.getCanHide()
            )
            .map((column) => {
                const displayName = columnNames[column.id] || column.id;
                return (
                <Label
                    key={column.id}
                    className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border text-xs cursor-pointer hover:bg-blue-50 transition"
                >
                    <Checkbox
                        className="h-4 w-4"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                        aria-label={`Toggle column ${displayName}`}
                    />
                    {displayName}
                </Label>
                )
            })}
        </div>
    </div>
  )
}


"use client"

import { DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu"
import { ListFilter } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

interface DataTableViewOptionsProps {
  columns: Record<string, { label: string }>;
  columnVisibility: Record<string, boolean>;
  setColumnVisibility: (updater: (old: Record<string, boolean>) => Record<string, boolean>) => void;
}

export function DataTableViewOptions({
  columns,
  columnVisibility,
  setColumnVisibility
}: DataTableViewOptionsProps) {

  const toggleColumn = (columnId: string) => {
    setColumnVisibility(old => ({
        ...old,
        [columnId]: !old[columnId]
    }));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto h-11 flex"
        >
          <ListFilter className="mr-2 h-4 w-4" />
          Columnas
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[150px]">
        <DropdownMenuLabel>Alternar columnas</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {Object.entries(columns).map(([key, { label }]) => {
          return (
            <DropdownMenuCheckboxItem
              key={key}
              className="capitalize"
              checked={columnVisibility[key]}
              onCheckedChange={() => toggleColumn(key)}
            >
              {label}
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

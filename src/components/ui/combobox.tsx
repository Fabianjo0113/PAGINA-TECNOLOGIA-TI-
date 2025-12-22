
"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "./scroll-area"
import { Input } from "./input"

interface ComboboxProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  useInternalSearch?: boolean;
}

function StandardCombobox({ options, value, onChange, placeholder, disabled }: Omit<ComboboxProps, 'useInternalSearch'>) {
    const [open, setOpen] = React.useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between font-normal"
                    disabled={disabled}
                >
                    {value ? options.find((option) => option.value === value)?.label : placeholder}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput placeholder="Buscar..." />
                    <CommandList>
                        <ScrollArea className="h-72">
                            <CommandEmpty>No se encontró la opción.</CommandEmpty>
                            <CommandGroup>
                                {options.map((option) => (
                                    <CommandItem
                                        key={option.value}
                                        value={option.label}
                                        onSelect={() => {
                                            onChange(option.value === value ? "" : option.value)
                                            setOpen(false)
                                        }}
                                    >
                                        <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                value === option.value ? "opacity-100" : "opacity-0"
                                            )}
                                        />
                                        {option.label}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </ScrollArea>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

function SearchableCombobox({ options, value, onChange, placeholder, disabled }: Omit<ComboboxProps, 'useInternalSearch'>) {
    const [open, setOpen] = React.useState(false);
    const [inputValue, setInputValue] = React.useState(value ? options.find(o => o.value === value)?.label || '' : '');
    const [searchTerm, setSearchTerm] = React.useState('');

    React.useEffect(() => {
        const selectedLabel = options.find(option => option.value === value)?.label;
        setInputValue(selectedLabel || '');
        setSearchTerm(selectedLabel || '');
    }, [value, options]);

    const filteredOptions = React.useMemo(() => 
        options.filter(option => 
            option.label.toLowerCase().includes(searchTerm.toLowerCase())
        ), 
    [options, searchTerm]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                 <Input
                    value={inputValue}
                    onChange={(e) => {
                        setInputValue(e.target.value);
                        setSearchTerm(e.target.value);
                        if (!open) setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    placeholder={placeholder}
                    disabled={disabled}
                    className="w-full"
                    autoComplete="off"
                />
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandList>
                        <ScrollArea className="h-72">
                             <CommandGroup>
                                {filteredOptions.length > 0 ? filteredOptions.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.label}
                                    onSelect={() => {
                                        onChange(option.value);
                                        setInputValue(option.label);
                                        setSearchTerm(option.label);
                                        setOpen(false);
                                    }}
                                >
                                    <Check className={cn("mr-2 h-4 w-4", value === option.value ? "opacity-100" : "opacity-0")} />
                                    {option.label}
                                </CommandItem>
                                )) : <CommandEmpty>No se encontraron resultados.</CommandEmpty>}
                            </CommandGroup>
                        </ScrollArea>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

export function Combobox({ useInternalSearch = false, ...props }: ComboboxProps) {
    if (useInternalSearch) {
        return <SearchableCombobox {...props} />;
    }
    return <StandardCombobox {...props} />;
}

    
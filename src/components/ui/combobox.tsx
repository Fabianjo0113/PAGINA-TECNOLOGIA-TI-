
"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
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
  options: { value: string; label: string; icon?: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  useInternalSearch?: boolean;
}

function StandardCombobox({ options, value, onChange, placeholder, disabled }: Omit<ComboboxProps, 'useInternalSearch'>) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (currentValue: string) => {
      onChange(currentValue === value ? "" : currentValue);
      setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className="input-redondo w-full justify-between flex items-center"
                    disabled={disabled}
                >
                    <span className="truncate">
                      {value ? options.find((option) => option.value === value)?.label : placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </button>
            </PopoverTrigger>
            <PopoverContent 
              className="w-[--radix-popover-trigger-width] p-0"
            >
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
                                        onSelect={() => handleSelect(option.value)}
                                        className={cn("relative", !option.icon && "pl-8")}
                                    >
                                        <Check
                                            className={cn(
                                                "absolute left-2 h-4 w-4",
                                                value === option.value ? "opacity-100" : "opacity-0"
                                            )}
                                        />
                                        {option.icon && <span className="mr-2">{option.icon}</span>}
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
    const [searchTerm, setSearchTerm] = React.useState('');

    const selectedLabel = React.useMemo(() => {
        return options.find(option => option.value === value)?.label || value;
    }, [value, options]);

    const filteredOptions = React.useMemo(() => {
        if (!searchTerm) return options;
        return options.filter(option => 
            option.label.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [options, searchTerm]);
    
    const handleSelect = (optionValue: string) => {
        onChange(optionValue);
        setSearchTerm('');
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className="input-redondo w-full justify-between flex items-center"
                    disabled={disabled}
                >
                    <span className="truncate">
                        {selectedLabel || placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                className="w-[--radix-popover-trigger-width] lista-elegante rounded-2xl"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <div>
                    <Input 
                        placeholder="Buscar..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input-moderno"
                    />
                    <div className="mt-2">
                        <ScrollArea className="h-60">
                            {filteredOptions.length > 0 ? filteredOptions.map((option) => (
                                <div
                                    key={option.value}
                                    className="opcion-elegante"
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        handleSelect(option.value);
                                    }}
                                >
                                    {option.icon && <span className="mr-2">{option.icon}</span>}
                                    {option.label}
                                </div>
                            )) : (
                                <p className="p-4 text-center text-sm text-slate-500">No se encontraron resultados.</p>
                            )}
                        </ScrollArea>
                    </div>
                </div>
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

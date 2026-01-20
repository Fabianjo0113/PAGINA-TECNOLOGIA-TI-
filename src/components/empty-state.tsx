
"use client";

import { Button } from "./ui/button";

interface EmptyStateProps {
    onClearFilters: () => void;
}

export function EmptyState({ onClearFilters }: EmptyStateProps) {
    return (
        <div className="empty-state col-span-full">
            <div className="empty-icon">🔍</div>
            <h3 className="text-xl font-semibold mt-4 text-foreground">No encontramos coincidencias</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm">
                Intenta buscar por otro término o ajusta los filtros de estado.
            </p>
            <Button onClick={onClearFilters} variant="outline" className="mt-6">
                Limpiar Filtros
            </Button>
        </div>
    );
}

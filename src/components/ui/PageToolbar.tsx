"use client";
import React from 'react';

interface PageToolbarProps {
  tipo: "ENTREGA" | "RETIRO" | "REUBICACION";
  estado?: string;
}

export function PageToolbar({ tipo, estado }: PageToolbarProps) {
  return (
    <header className="w-full sticky top-0 z-40 bg-white shadow-sm rounded-b-lg flex items-center justify-between px-6 py-3 mb-4 -mx-4 lg:-mx-8 border-b dark:bg-slate-900">
      <div className="text-slate-800 dark:text-slate-200 font-semibold text-lg">
        Actas TIC – FOR‑TIC‑07
      </div>
      <div className="flex items-center gap-4">
        {estado && (
          <span className="text-xs px-3 py-1 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
            Estado: {estado}
          </span>
        )}
        {tipo && (
          <span className="text-xs px-3 py-1 font-semibold rounded-full bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-200">
            Tipo: {tipo}
          </span>
        )}
      </div>
    </header>
  );
}

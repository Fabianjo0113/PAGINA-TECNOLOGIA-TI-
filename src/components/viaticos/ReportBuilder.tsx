
"use client";

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface ReportBuilderProps {
  rows: any[];
  onClose: () => void;
}

export function ReportBuilder({ rows, onClose }: ReportBuilderProps) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Constructor de Reportes</DialogTitle>
          <DialogDescription>
            Funcionalidad en desarrollo para crear reportes personalizados.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <p>Esta sección permitirá seleccionar columnas, agrupar datos y generar informes visuales a partir de las <strong>{rows.length}</strong> filas seleccionadas.</p>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

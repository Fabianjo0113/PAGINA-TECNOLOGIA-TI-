
"use client";
import * as React from "react";
import CalendarioFluentCO from "@/components/ui/CalendarioFluentCO";

export default function DemoFechas() {
  const [fechaEntrega, setFechaEntrega] = React.useState<Date | null>(new Date());
  const [fechaFirma, setFechaFirma] = React.useState<Date | null>(null);

  return (
    <div style={{ padding: 20, maxWidth: 520, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <h2>Demo – Fecha con festivos (Colombia)</h2>
      
      <div>
        <CalendarioFluentCO
          label="Fecha de entrega (con fecha inicial)"
          value={fechaEntrega}
          onChange={setFechaEntrega}
        />
        <pre style={{ marginTop: 12, background: "#0f172a", color: "#e2e8f0", padding: 12, borderRadius: 8 }}>
          Valor: {fechaEntrega?.toISOString() ?? "null"}
        </pre>
      </div>

      <div>
        <CalendarioFluentCO
          label="Fecha de firma (sin fecha inicial)"
          value={fechaFirma}
          onChange={setFechaFirma}
        />
        <pre style={{ marginTop: 12, background: "#0f172a", color: "#e2e8f0", padding: 12, borderRadius: 8 }}>
          Valor: {fechaFirma?.toISOString() ?? "null"}
        </pre>
      </div>
    </div>
  );
}

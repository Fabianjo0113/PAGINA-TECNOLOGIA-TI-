"use client";
import * as React from "react";
import CalendarioFluentCO from "@/components/ui/CalendarioFluentCO";

export default function DemoFechas() {
  const [fecha, setFecha] = React.useState<Date | null>(new Date());

  return (
    <div style={{ padding: 20, maxWidth: 520 }}>
      <h2>Demo – Fecha con festivos (Colombia)</h2>
      <CalendarioFluentCO
        label="Fecha del acta"
        value={fecha}
        onChange={setFecha}
        // minDate={new Date(2024,0,1)}
        // maxDate={new Date(2027,11,31)}
      />
      <pre style={{ marginTop: 12, background: "#0f172a", color: "#e2e8f0", padding: 12, borderRadius: 8 }}>
        {fecha?.toISOString() ?? "null"}
      </pre>
    </div>
  );
}

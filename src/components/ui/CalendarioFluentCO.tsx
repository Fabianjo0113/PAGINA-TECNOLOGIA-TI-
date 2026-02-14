"use client";
import * as React from "react";
import { buildFestivosCO, MESES, DIAS, fmtDDMMYYYY, isoDate } from "@/lib/calendario/festivosCO";

type Props = {
  value?: Date | null;
  onChange?: (d: Date | null) => void;
  label?: string;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export default function CalendarioFluentCO({
  value,
  onChange,
  label,
  placeholder = "Selecciona una fecha",
  minDate,
  maxDate,
  disabled,
}: Props) {
  const [selected, setSelected] = React.useState<Date | null>(value ?? null);
  const [open, setOpen] = React.useState(false);
  const [view, setView] = React.useState<Date>(() => {
    const base = value ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [festivos, setFestivos] = React.useState<Record<string, string[]>>({});

  React.useEffect(() => {
    const y = view.getFullYear();
    setFestivos(buildFestivosCO(y));
  }, [view]);

  React.useEffect(() => setSelected(value ?? null), [value]);

  // estilos inline (puedes moverlos a CSS global)
  const styles: Record<string, React.CSSProperties> = {
    field: { display: "grid", gridTemplateColumns: "1fr auto", gap: 8, position: "relative" },
    input: { width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff" },
    btn: { border: "1px solid #cbd5e1", background: "#fff", borderRadius: 8, padding: "10px 12px", cursor: "pointer" },
    popup: { position: "absolute", top: 48, left: 0, width: 640, background: "#fff", border: "1px solid #cbd5e1",
      borderRadius: 12, boxShadow: "0 8px 28px rgba(0,0,0,.15)", display: open ? "block" : "none", zIndex: 50 },
    cal: { display: "grid", gridTemplateColumns: "1fr 220px", gap: 16, padding: 16 },
    monthH: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "6px 4px 10px" },
    icon: { border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff", padding: 6, cursor: "pointer" },
    dow: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, margin: "0 4px 6px" },
    grid: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, margin: "0 4px 12px" },
    cell: { height: 36, display: "grid", placeItems: "center", borderRadius: 8, cursor: "pointer",
      position: "relative", border: "1px solid transparent" },
  };

  const isDisabled = (d: Date) => {
    if (disabled) return true;
    if (minDate && d < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) return true;
    if (maxDate && d > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) return true;
    return false;
  };

  const renderGrid = () => {
    const y = view.getFullYear(), m = view.getMonth();
    const first = new Date(y, m, 1);
    const firstw = first.getDay(); // 0=Dom
    const blanks = firstw === 0 ? 0 : firstw;
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < blanks; i++) nodes.push(<div key={`b${i}`} />);

    const daysInMonth = new Date(y, m + 1, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(y, m, d);
      const w = date.getDay();
      const id = isoDate(date);
      const isSun = w === 0;
      const fest = festivos[id] || [];
      const isToday = isoDate(date) === isoDate(new Date());
      const isSel = selected && isoDate(date) === isoDate(selected);
      const disabledCell = isDisabled(date);

      const classBg =
        fest.length ? { background: "#ffefef", border: "1px solid #f19999" } :
        isSun     ? { background: "#fafafa" } :
        undefined;

      const classSel = isSel ? { background: "#dbeafe", border: "2px solid #8fb6ff" } : {};
      const classToday = isToday ? { background: "#e3f0ff", border: "1px solid #9cc1ff" } : {};
      const style = { ...styles.cell, ...classBg, ...classSel, ...classToday, opacity: disabledCell ? .5 : 1 };

      nodes.push(
        <div
          key={id}
          style={style}
          onClick={() => {
            if (disabledCell) return;
            setSelected(date);
            onChange?.(date);
            setOpen(false);
          }}
          title={fest.join(", ")}
        >
          <div style={{ fontWeight: 600, color: isSun ? "#b45309" : undefined }}>{d}</div>
          {fest.length > 0 && (
            <div style={{
              position: "absolute", bottom: 2, left: 4, right: 4, fontSize: 10,
              color: "#9ca3af", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
            }}>
              {fest.join(", ")}
            </div>
          )}
        </div>
      );
    }
    return nodes;
  };

  const formatTitle = () => `${MESES[view.getMonth()]} ${view.getFullYear()}`;

  return (
    <div>
      {label && <div style={{ marginBottom: 6, fontSize: 12, color: "#475569" }}>{label}</div>}
      <div style={styles.field}>
        <input
          className="cal-input"
          style={styles.input}
          readOnly
          placeholder={placeholder}
          value={selected ? fmtDDMMYYYY(selected) : ""}
          onClick={() => !disabled && setOpen((v) => !v)}
        />
        <button style={styles.btn} onClick={() => !disabled && setOpen((v) => !v)} disabled={disabled}>
          Calendario
        </button>

        <div style={styles.popup} role="dialog" aria-modal="true">
          <div style={styles.cal}>
            {/* Columna Mes */}
            <div>
              <div style={styles.monthH}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{formatTitle()}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button style={styles.icon} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>◀</button>
                  <button style={styles.icon} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>▶</button>
                </div>
              </div>
              <div style={styles.dow}>
                {["D","L","M","X","J","V","S"].map((x) => (
                  <div key={x} style={{ fontWeight: 600, color: "#475569", textAlign: "center" }}>{x}</div>
                ))}
              </div>
              <div style={styles.grid}>{renderGrid()}</div>

              <div style={{ display: "flex", gap: 12, alignItems: "center", color: "#64748b" }}>
                <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                  <i style={{ width: 14, height: 14, borderRadius: 4, border: "1px solid #f19999", background: "#ffefef" }}></i> Festivo
                </span>
                <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                  <i style={{ width: 14, height: 14, borderRadius: 4, border: "1px solid #e5e7eb", background: "#fafafa" }}></i> Domingo
                </span>
                <button style={{ marginLeft: "auto", ...styles.btn }} onClick={() => setOpen(false)}>Cerrar</button>
              </div>
            </div>

            {/* Columna Años/Meses */}
            <div style={{ borderLeft: "1px solid #cbd5e1", paddingLeft: 12 }}>
              <div style={{ textAlign: "center", fontWeight: 700, marginBottom: 8 }}>{view.getFullYear()}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
                {["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"].map((m, i) => (
                  <div
                    key={m}
                    onClick={() => setView(new Date(view.getFullYear(), i, 1))}
                    style={{
                      padding: 6, border: "1px solid #cbd5e1", borderRadius: 8, textAlign: "center",
                      cursor: "pointer", background: view.getMonth() === i ? "#eef5ff" : "#fff",
                    }}
                  >
                    {m}
                  </div>
                ))}
              </div>
              <div style={{ textAlign: "center", marginTop: 8 }}>
                <button style={styles.btn} onClick={() => setView(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
                  Hoy
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Panel informativo (opcional) */}
      <div style={{ marginTop: 12, border: "1px solid #cbd5e1", borderRadius: 12, background: "#fff" }}>
        <div style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1", display: "flex", justifyContent: "space-between" }}>
          <b>{selected ? `${DIAS[(selected as Date).getDay()]} ${selected?.getDate()} de ${MESES[selected?.getMonth()!]} de ${selected?.getFullYear()}` : "—"}</b>
          <span
            style={{
              display: "inline-flex", gap: 6, alignItems: "center", padding: "4px 8px",
              borderRadius: 999, border: "1px solid #cbd5e1",
              background: selected ? "#fff" : "#fff", color: "#0f172a"
            }}
          >
            {(() => {
              if (!selected) return "—";
              const id = isoDate(selected);
              const fest = festivos[id] || [];
              if (fest.length) return "NO laborable (Festivo)";
              if (selected.getDay() === 0) return "Domingo (No laborable)";
              return "Laborable";
            })()}
          </span>
        </div>
        <div style={{ padding: 12, color: "#475569" }}>
          {selected ? (() => {
            const fest = festivos[isoDate(selected)] || [];
            if (fest.length) return (<div><b>Festivo(s):</b><ul style={{ margin: "8px 0 0 16px" }}>{fest.map((x) => <li key={x}>{x}</li>)}</ul></div>);
            if (selected.getDay() === 0) return <span>En domingo usualmente no se programan actividades laborales regulares.</span>;
            return <span>No es festivo. Se pueden programar actividades.</span>;
          })() : "Selecciona un día del calendario…"}
        </div>
      </div>
    </div>
  );
}
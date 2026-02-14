
"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { buildFestivosCO, MESES, DIAS, fmtDDMMYYYY, isoDate } from "@/lib/calendario/festivosCO";
import { CalendarIcon } from 'lucide-react';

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
  
  // For portal positioning
  const [coords, setCoords] = React.useState({ x: 0, y: 0 });
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const y = view.getFullYear();
    setFestivos(buildFestivosCO(y));
  }, [view]);

  React.useEffect(() => setSelected(value ?? null), [value]);

  const styles: Record<string, React.CSSProperties> = {
    field: { position: "relative" },
    input: {
      width: "100%",
      height: 44, // Consistent height
      padding: "10px 12px",
      border: "1px solid #cbd5e1",
      borderRadius: 8,
      background: "#fff",
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    popup: {
      position: 'fixed',
      boxShadow: "0 8px 28px rgba(0,0,0,.15)",
      zIndex: 9999,
      background: "#fff",
      border: "1px solid #cbd5e1",
      borderRadius: 12,
    },
    monthH: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "6px 4px 10px" },
    icon: { border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff", padding: 6, cursor: "pointer" },
    dow: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, margin: "0 4px 6px" },
    grid: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, margin: "0 4px 12px" },
    cell: { height: 36, display: "grid", placeItems: "center", borderRadius: 8, cursor: "pointer",
      position: "relative", border: "1px solid transparent" },
    btn: { border: "1px solid #cbd5e1", background: "#fff", borderRadius: 8, padding: "8px 12px", cursor: "pointer" },
  };

  const isDisabled = (d: Date) => {
    if (disabled) return true;
    if (minDate && d < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) return true;
    if (maxDate && d > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) return true;
    return false;
  };

  const handleToggle = React.useCallback(() => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      let top = rect.bottom + 5;
      let left = rect.left;

      if (left + 640 > window.innerWidth) {
        left = window.innerWidth - 640 - 10;
      }
      if (top + 450 > window.innerHeight) {
          top = rect.top - 460;
      }
      setCoords({ x: left, y: top });
    }
    setOpen(true);
  }, [disabled, open]);

  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
        if (
            triggerRef.current && !triggerRef.current.contains(event.target as Node) &&
            popupRef.current && !popupRef.current.contains(event.target as Node)
        ) {
            setOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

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
  
  const calendarPopup = open ? createPortal(
    <div
      ref={popupRef}
      style={{
        ...styles.popup,
        top: `${coords.y}px`,
        left: `${coords.x}px`,
      }}
      className="fluent-cal-popup"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
    >
        <div className="fluent-cal-grid" style={{padding: 16}}>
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
    </div>, document.body
  ) : null;
  
  return (
    <div>
      {label && <div style={{ marginBottom: 6, fontSize: 12, color: "#475569" }}>{label}</div>}
      <div
        ref={triggerRef}
        onClick={handleToggle}
        style={styles.field}
        role="button"
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
      >
        <div style={{...styles.input, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1 }}>
            <span style={{ color: selected ? 'inherit' : '#9ca3af' }}>
                {selected ? fmtDDMMYYYY(selected) : placeholder}
            </span>
            <CalendarIcon style={{ width: 16, height: 16, color: '#9ca3af' }} />
        </div>
      </div>
      {calendarPopup}
    </div>
  );
}

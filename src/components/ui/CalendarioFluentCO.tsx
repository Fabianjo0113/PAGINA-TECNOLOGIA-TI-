
"use client";
import * as React from "react";
import { createPortal } from "react-dom";

/** Abreviaturas ES y labels */
const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const SHORT = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const DOW = ["lu","ma","mi","ju","vi","sá","do"]; // semana inicia en Lunes

type Props = {
  label?: string;
  value?: Date|null;
  onChange?: (d: Date|null)=>void;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  /** si quieres bloquear al sellar */
  disabled?: boolean;
};

export default function CalendarioFluentCO({
  label,
  value,
  onChange,
  placeholder = "Selecciona fecha",
  minDate,
  maxDate,
  disabled,
}: Props){
  const anchorRef = React.useRef<HTMLDivElement|null>(null);
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Date|null>(value ?? null);
  const [view, setView] = React.useState<Date>(()=> {
    const base = value ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [pos, setPos] = React.useState<{top:number; left:number}>({top:0,left:0});

  React.useEffect(()=> setSelected(value ?? null), [value]);

  /** Reposiciona el popup usando portal/fixed */
  const placePopup = React.useCallback(()=>{
    if(!anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    const gap = 8;
    const popupW = 640;
    const popupH = 360; // aprox
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = r.left;
    if (left + popupW > vw - 8) left = Math.max(8, vw - popupW - 8);

    let topBelow = r.bottom + gap;
    let top = topBelow;
    if (topBelow + popupH > vh - 8) {
      const topAbove = r.top - gap - popupH;
      top = (topAbove >= 8) ? topAbove : Math.max(8, vh - popupH - 8);
    }
    setPos({ top, left });
  },[]);

  React.useEffect(()=>{
    if(open) {
      placePopup();
      const onScroll = () => placePopup();
      const onResize = () => placePopup();
      window.addEventListener("scroll", onScroll, true);
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("scroll", onScroll, true);
        window.removeEventListener("resize", onResize);
      };
    }
  },[open, placePopup]);

  /** Cierra al hacer click fuera */
  React.useEffect(()=>{
    if(!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      const popupEl = document.getElementById("fluent-cal-popup");
      if(popupEl && (popupEl.contains(t) || anchorRef.current?.contains(t))) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return ()=>document.removeEventListener("mousedown", onDoc);
  },[open]);

  const isDisabled = (d: Date) => {
    if (disabled) return true;
    if (minDate && d < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) return true;
    if (maxDate && d > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) return true;
    return false;
  };

  /** Helpers */
  const pad2 = (n:number)=> String(n).padStart(2,"0");
  const fmt = (d:Date|null)=> d ? `${pad2(d.getDate())}/${pad2(d.getMonth()+1)}/${d.getFullYear()}` : "";

  /** Render de celdas (lunes como primer día) */
  const renderDays = ()=>{
    const y = view.getFullYear();
    const m = view.getMonth();
    const first = new Date(y, m, 1);
    // getDay(): 0=Dom...6=Sab -> convertimos a Lunes=0 ... Domingo=6
    const js = first.getDay(); // 0..6
    const mondayIndex = (js + 6) % 7; // 0..6, 0=lunes
    const blanks: JSX.Element[] = [];
    for(let i=0;i<mondayIndex;i++) blanks.push(<div key={`b${i}`}></div>);
    const nodes: JSX.Element[] = [];
    const daysInMonth = new Date(y, m+1, 0).getDate();
    const today = new Date();
    const isSameDay = (a:Date,b:Date)=> a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();

    for(let d=1; d<=daysInMonth; d++){
      const date = new Date(y,m,d);
      const wd = (date.getDay()+6)%7;           // 0=lunes..6=domingo
      const sunday = wd===6;
      const sel = selected && isSameDay(date, selected);
      const todayFlag = isSameDay(date, today);
      const dis = isDisabled(date);

      let cls = "fluent-cal-cell";
      if (sunday) cls += " sunday";
      if (todayFlag) cls += " today";
      if (sel) cls += " selected";

      nodes.push(
        <div key={d} className={cls} aria-disabled={dis} onClick={()=>{
          if(dis) return;
          setSelected(date);
          onChange?.(date);
          setOpen(false);
        }}>
          <div className="num" style={{fontWeight:600, color:sunday? "#b45309": undefined}}>{d}</div>
        </div>
      );
    }
    return [...blanks, ...nodes];
  };

  /** Meses/año panel derecho */
  const YearPanel = ()=>{
    return (
      <div className="fluent-cal-year-col">
        <div className="fluent-cal-yr-head">
          <button className="fluent-cal-icon" onClick={()=> setView(new Date(view.getFullYear()-1, view.getMonth(), 1))}>◀</button>
          <div style={{fontWeight:700}}>{view.getFullYear()}</div>
          <button className="fluent-cal-icon" onClick={()=> setView(new Date(view.getFullYear()+1, view.getMonth(), 1))}>▶</button>
        </div>
        <div className="fluent-cal-yrs">
          {SHORT.map((mm, i)=>(
            <div
              key={mm}
              className={`fluent-cal-mbtn ${view.getMonth()===i? "active":""}`}
              onClick={()=> setView(new Date(view.getFullYear(), i, 1))}
            >
              {mm}
            </div>
          ))}
        </div>
        <div style={{textAlign:"center", marginTop:8}}>
          <button className="fluent-cal-icon" onClick={()=>{
            const t = new Date();
            setView(new Date(t.getFullYear(), t.getMonth(), 1));
          }}>Hoy</button>
        </div>
        <div className="fluent-cal-legend">
          <span><i className="fluent-cal-dot sun"></i> Domingo</span>
        </div>
      </div>
    );
  };

  const popup = open ? createPortal(
    <div
      id="fluent-cal-popup"
      className="fluent-cal-popup"
      style={{ top: pos.top, left: pos.left }}
      role="dialog" aria-modal={true}
    >
      <div className="fluent-cal-grid">
        {/* Columna del Mes */}
        <div>
          <div className="fluent-cal-month-head">
            <button className="fluent-cal-icon" onClick={()=> setView(new Date(view.getFullYear(), view.getMonth()-1, 1))}>◀</button>
            <div style={{fontWeight:700, fontSize:16}}>{MONTHS[view.getMonth()]} {view.getFullYear()}</div>
            <button className="fluent-cal-icon" onClick={()=> setView(new Date(view.getFullYear(), view.getMonth()+1, 1))}>▶</button>
          </div>

          <div className="fluent-cal-dow">
            {DOW.map((x)=> <div key={x} style={{textAlign:"center", fontWeight:600, color:"#64748b"}}>{x}</div>)}
          </div>
          <div className="fluent-cal-days">{renderDays()}</div>
        </div>

        {/* Panel de meses/año a la derecha */}
        <YearPanel/>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div>
      {label && <div style={{ marginBottom: 6, fontSize: 12, color: "#475569" }}>{label}</div>}
      {/* Anchor / Input */}
      <div ref={anchorRef} style={{ position:"relative", display:"grid", gridTemplateColumns:"1fr auto", gap:8 }}>
        {/* ATENCIÓN: si sigues usando <input type="date"> nativo, lo deshabilitamos para evitar su popup */}
        <input
          className="disable-native"
          type="text"
          readOnly
          value={fmt(selected)}
          placeholder={placeholder}
          style={{ width:"100%", padding:"10px 12px", border:"1px solid #cbd5e1", borderRadius:8, background:"#fff", cursor:disabled?"not-allowed":"pointer" }}
          onClick={()=> !disabled && setOpen(v=>!v)}
        />
        <button
          type="button"
          onClick={()=> !disabled && setOpen(v=>!v)}
          style={{ border:"1px solid #cbd5e1", background:"#fff", borderRadius:8, padding:"10px 12px", cursor:disabled?"not-allowed":"pointer" }}
        >
          📅
        </button>
      </div>
      {popup}
    </div>
  );
}

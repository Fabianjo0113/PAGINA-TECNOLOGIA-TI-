
// Cálculo de Pascua (Meeus/Oudin) y mapa de festivos observados (Ley Emiliani).
// Salida: Record<ISO, string[]> con nombres de festivos para el año dado.

export type FestivosMap = Record<string, string[]>;
const pad2 = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;

// 1) Pascua occidental (Gregoriano) – algoritmo de Meeus/Oudin
export function easterDate(year: number): Date {
  const f = Math.floor;
  const G = year % 19;
  const C = f(year / 100);
  const H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30;
  const I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11));
  const J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7;
  const L = I - J;
  const m = 3 + f((L + 40) / 44);
  const d = L + 28 - 31 * f(m / 4);
  return new Date(year, m - 1, d, 12); // Use noon to avoid timezone issues
}

// 2) Ley Emiliani: mueve al lunes si no cae lunes
export function moveToMonday(date: Date): Date {
  const out = new Date(date);
  out.setHours(12, 0, 0, 0); // Normalize time
  const w = out.getDay(); // 0=Dom, 1=Lun...6=Sab
  if (w === 1) return out; // ya es lunes
  const add = w === 0 ? 1 : 8 - w; // domingo->+1; martes(2)->+6; etc.
  out.setDate(out.getDate() + add);
  return out;
}

// 3) Construcción del mapa de festivos observados (key=ISO -> nombres)
export function buildFestivosCO(year: number): FestivosMap {
  const m: FestivosMap = {};
  const add = (date: Date, name: string) => {
    date.setHours(12, 0, 0, 0); // Normalize time to avoid DST issues
    const k = iso(date);
    (m[k] ||= []).push(name);
  };

  const pascua = easterDate(year);
  
  // Fijos (inamovibles)
  add(new Date(year, 0, 1), "Año Nuevo");
  add(new Date(year, 4, 1), "Día del Trabajo");
  add(new Date(year, 6, 20), "Independencia de Colombia");
  add(new Date(year, 7, 7), "Batalla de Boyacá");
  add(new Date(year, 11, 8), "Inmaculada Concepción");
  add(new Date(year, 11, 25), "Navidad");

  // Relativos a Pascua (inamovibles)
  const juevesSanto = new Date(pascua); juevesSanto.setDate(pascua.getDate() - 3);
  const viernesSanto = new Date(pascua); viernesSanto.setDate(pascua.getDate() - 2);
  add(juevesSanto, "Jueves Santo");
  add(viernesSanto, "Viernes Santo");

  // Trasladables (Emiliani)
  add(moveToMonday(new Date(year, 0, 6)), "Reyes Magos");
  add(moveToMonday(new Date(year, 2, 19)), "San José");
  add(moveToMonday(new Date(year, 5, 29)), "San Pedro y San Pablo");
  add(moveToMonday(new Date(year, 7, 15)), "Asunción de la Virgen");
  add(moveToMonday(new Date(year, 9, 12)), "Día de la Raza");
  add(moveToMonday(new Date(year, 10, 1)), "Todos los Santos");
  add(moveToMonday(new Date(year, 10, 11)), "Independencia de Cartagena");
  
  // Relativos a Pascua y trasladables
  const asc = new Date(pascua); asc.setDate(pascua.getDate() + 43); // 43 days after Easter Sunday
  add(moveToMonday(asc), "Ascensión del Señor");

  const corpus = new Date(pascua); corpus.setDate(pascua.getDate() + 64); // 64 days after Easter Sunday
  add(moveToMonday(corpus), "Corpus Christi");

  const sagrado = new Date(pascua); sagrado.setDate(pascua.getDate() + 71); // 71 days after Easter Sunday
  add(moveToMonday(sagrado), "Sagrado Corazón de Jesús");

  return m;
}

// Helpers
export const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export const DIAS = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
export const fmtDDMMYYYY = (d: Date) => `${pad2(d.getDate())}/${pad2(d.getMonth()+1)}/${d.getFullYear()}`;
export const isoDate = iso;

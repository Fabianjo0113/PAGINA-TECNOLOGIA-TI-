
'use client';

// Function to get Easter date for a given year (using the "Anonymous Gregorian" algorithm)
const getEaster = (year: number): Date => {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
};

// Function to move a date to the next Monday if it's not already a Monday
const moveToNextMonday = (date: Date): Date => {
    const dayOfWeek = date.getDay(); // Sunday = 0, Monday = 1, ..., Saturday = 6
    if (dayOfWeek === 0) { // Sunday
        return new Date(date.setDate(date.getDate() + 1));
    }
    if (dayOfWeek > 1) { // Tuesday to Saturday
        return new Date(date.setDate(date.getDate() + (8 - dayOfWeek)));
    }
    return date; // It's already Monday
};

// Function to get all Colombian holidays for a given year
export const getColombianHolidays = (year: number): { date: Date; name: string }[] => {
    const easter = getEaster(year);
    const holidays: { date: Date; name: string }[] = [];

    // Fixed holidays
    holidays.push({ date: new Date(year, 0, 1), name: "Año Nuevo" });
    holidays.push({ date: new Date(year, 4, 1), name: "Día del Trabajo" });
    holidays.push({ date: new Date(year, 6, 20), name: "Grito de la Independencia" });
    holidays.push({ date: new Date(year, 7, 7), name: "Batalla de Boyacá" });
    holidays.push({ date: new Date(year, 11, 8), name: "Inmaculada Concepción" });
    holidays.push({ date: new Date(year, 11, 25), name: "Navidad" });

    // Holidays that move to the next Monday (Ley Emiliani)
    holidays.push({ date: moveToNextMonday(new Date(year, 0, 6)), name: "Reyes Magos" });
    holidays.push({ date: moveToNextMonday(new Date(year, 2, 19)), name: "San José" });
    holidays.push({ date: moveToNextMonday(new Date(year, 5, 29)), name: "San Pedro y San Pablo" });
    holidays.push({ date: moveToNextMonday(new Date(year, 7, 15)), name: "Asunción de la Virgen" });
    holidays.push({ date: moveToNextMonday(new Date(year, 9, 12)), name: "Día de la Raza" });
    holidays.push({ date: moveToNextMonday(new Date(year, 10, 1)), name: "Todos los Santos" });
    holidays.push({ date: moveToNextMonday(new Date(year, 10, 11)), name: "Independencia de Cartagena" });

    // Holidays dependent on Easter
    holidays.push({ date: new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 3), name: "Jueves Santo" });
    holidays.push({ date: new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 2), name: "Viernes Santo" });
    holidays.push({ date: moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 43)), name: "Ascensión del Señor" });
    holidays.push({ date: moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 64)), name: "Corpus Christi" });
    holidays.push({ date: moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 71)), name: "Sagrado Corazón" });

    // Filter out duplicates and return sorted dates
    const uniqueDates = new Map<number, { date: Date; name: string }>();
    holidays.forEach(h => {
        uniqueDates.set(h.date.getTime(), h);
    });
    
    const uniqueHolidays = Array.from(uniqueDates.values());

    return uniqueHolidays.sort((a, b) => a.date.getTime() - b.date.getTime());
};

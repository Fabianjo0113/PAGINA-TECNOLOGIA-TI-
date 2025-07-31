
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
export const getColombianHolidays = (year: number): Date[] => {
    const easter = getEaster(year);
    const holidays: Date[] = [];

    // Fixed holidays
    holidays.push(new Date(year, 0, 1));  // Año Nuevo
    holidays.push(new Date(year, 4, 1));  // Día del Trabajo
    holidays.push(new Date(year, 6, 20)); // Grito de la Independencia
    holidays.push(new Date(year, 7, 7));  // Batalla de Boyacá
    holidays.push(new Date(year, 11, 8)); // Inmaculada Concepción
    holidays.push(new Date(year, 11, 25));// Navidad

    // Holidays that move to the next Monday (Ley Emiliani)
    holidays.push(moveToNextMonday(new Date(year, 0, 6)));    // Reyes Magos
    holidays.push(moveToNextMonday(new Date(year, 2, 19)));   // San José
    holidays.push(moveToNextMonday(new Date(year, 5, 29)));   // San Pedro y San Pablo
    holidays.push(moveToNextMonday(new Date(year, 7, 15)));   // Asunción de la Virgen
    holidays.push(moveToNextMonday(new Date(year, 9, 12)));   // Día de la Raza
    holidays.push(moveToNextMonday(new Date(year, 10, 1)));  // Todos los Santos
    holidays.push(moveToNextMonday(new Date(year, 10, 11))); // Independencia de Cartagena

    // Holidays dependent on Easter
    holidays.push(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 3)); // Jueves Santo
    holidays.push(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 2)); // Viernes Santo
    holidays.push(moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 43))); // Ascensión del Señor
    holidays.push(moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 64))); // Corpus Christi
    holidays.push(moveToNextMonday(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 71))); // Sagrado Corazón

    // Filter out duplicates and return sorted dates
    const uniqueDates = holidays.map(d => d.getTime());
    const uniqueHolidays = [...new Set(uniqueDates)].map(time => new Date(time));

    return uniqueHolidays.sort((a, b) => a.getTime() - b.getTime());
};

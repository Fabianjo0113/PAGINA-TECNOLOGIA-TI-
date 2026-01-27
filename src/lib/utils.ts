import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


// Function to convert number to words
const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
const decenas = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const especiales = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

function convertirDecenas(n: number): string {
    if (n < 10) return unidades[n];
    if (n >= 10 && n < 20) return especiales[n - 10];
    const u = n % 10;
    const d = Math.floor(n / 10);
    if (u === 0) return decenas[d];
    return `${decenas[d]} Y ${unidades[u]}`;
}

function convertirCentenas(n: number): string {
    const c = Math.floor(n / 100);
    const d = n % 100;
    if (n === 100) return 'CIEN';
    if (c === 0) return convertirDecenas(d);
    return `${centenas[c]} ${convertirDecenas(d)}`;
}

function convertirMiles(n: number): string {
    if (n < 1000) return convertirCentenas(n);
    const m = Math.floor(n / 1000);
    const c = n % 1000;
    const miles = m === 1 ? 'MIL' : `${convertirCentenas(m)} MIL`;
    const centenasStr = c > 0 ? ` ${convertirCentenas(c)}` : '';
    return `${miles}${centenasStr}`;
}

function convertirMillones(n: number): string {
    if (n < 1000000) return convertirMiles(n);
    const m = Math.floor(n / 1000000);
    const miles = n % 1000000;
    const millones = m === 1 ? 'UN MILLON' : `${convertirCentenas(m)} MILLONES`;
    const milesStr = miles > 0 ? ` ${convertirMiles(miles)}` : '';
    return `${millones}${milesStr}`;
}

export function numberToWords(n: number): string {
    if (n === 0) return 'CERO';
    if (n < 0) return `MENOS ${numberToWords(Math.abs(n))}`;
    return convertirMillones(n).trim();
}

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};


export const getInitials = (name?: string | null): string => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

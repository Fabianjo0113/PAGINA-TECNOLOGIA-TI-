
"use client";

// This file simulates a database or a configuration service for suppliers.
// In a real application, this would come from Firestore or an API.

export interface Supplier {
    id: string;
    nombre: string;
    nit: string;
    direccion: string;
    ciudad: string;
    telefono: string;
    email: string;
    contacto: string;
}

export let initialSuppliers: Supplier[] = [
    { 
        id: '1', 
        nombre: 'Suministros y Soluciones SAS', 
        nit: '900.123.456-7',
        direccion: 'Cra 50 # 80 - 180',
        ciudad: 'Barranquilla',
        telefono: '3001234567',
        email: 'ventas@suministros.com.co',
        contacto: 'Ana Pérez'
    },
    { 
        id: '2', 
        nombre: 'TecnoGlobal Colombia',
        nit: '800.987.654-3',
        direccion: 'Calle 72 # 45 - 20',
        ciudad: 'Cartagena',
        telefono: '3109876543',
        email: 'info@tecnoglobal.co',
        contacto: 'Carlos López'
    },
    { 
        id: '3', 
        nombre: 'Partes y PC Ltda',
        nit: '901.234.567-8',
        direccion: 'Av. El Dorado # 68C - 61',
        ciudad: 'Bogotá D.C.',
        telefono: '3215558989',
        email: 'comercial@partesypc.com',
        contacto: 'Lucía Méndez'
    },
];

// This function simulates updating the suppliers in the "database".
export function setSuppliers(newSuppliers: Supplier[]) {
    console.log("Mock 'setSuppliers' called. In a real app, this would save to a database.");
    initialSuppliers = newSuppliers;
}

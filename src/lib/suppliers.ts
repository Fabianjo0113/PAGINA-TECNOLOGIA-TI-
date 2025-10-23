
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

export let initialSuppliers: Supplier[] = [];

// This function simulates updating the suppliers in the "database".
export function setSuppliers(newSuppliers: Supplier[]) {
    console.log("Mock 'setSuppliers' called. In a real app, this would save to a database.");
    initialSuppliers = newSuppliers;
}

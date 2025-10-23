
"use client";

// This file simulates a database or a configuration service for suppliers.
// In a real application, this would come from Firestore or an API.

export let initialSuppliers: string[] = [
    "Proveedor A",
    "Proveedor B",
    "Proveedor C",
];

// This function simulates updating the suppliers in the "database".
export function setSuppliers(newSuppliers: string[]) {
    console.log("Mock 'setSuppliers' called. In a real app, this would save to a database.");
    initialSuppliers = newCategories;
}

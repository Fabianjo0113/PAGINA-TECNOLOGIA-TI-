
"use client";

// Este archivo simula una base de datos o un servicio de configuración para las categorías.
// En una aplicación real, esto provendría de Firestore o una API.

export let initialCategories: string[] = [
    "Componentes Internos",
    "Periféricos",
    "Dispositivos de Red",
    "Partes de Carcasa",
    "Cables y Adaptadores",
];

// Esta función simula la actualización de las categorías en la "base de datos".
// En este caso, solo actualiza la variable local.
export function setCategories(newCategories: string[]) {
    console.log("Mock 'setCategories' called. In a real app, this would save to a database.");
    initialCategories = newCategories;
}

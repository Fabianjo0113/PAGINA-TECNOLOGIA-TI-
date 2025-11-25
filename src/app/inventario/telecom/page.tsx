"use client";

import React from 'react';
import { InventoryPageComponent } from '@/components/inventario-page-component';

function TelecomInventoryPage() {
  return (
    <>
      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h1 className="text-2xl font-bold text-blue-600">Inventario de Telecomunicaciones</h1>
        <p className="text-gray-500">Gestiona todos los activos de red como switches, routers y firewalls.</p>
      </div>
      <InventarioPageComponent 
        categoryFilter="Telecomunicaciones" 
      />
    </>
  );
}

export default function TelecomPage() {
    return <TelecomInventoryPage />;
}

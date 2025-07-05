"use client";

import { ViaticosForm } from '@/components/viaticos-form';

export default function ViaticosPage() {
  return (
    <div 
      className="w-full p-4"
      style={{
        backgroundImage: "url('https://i.ibb.co/zWkG1Ctg/fondo-tabla-de-viaticos.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        minHeight: 'calc(100vh - 80px)', // Adjust height to fill viewport minus header
      }}
    >
      <ViaticosForm />
    </div>
  );
}

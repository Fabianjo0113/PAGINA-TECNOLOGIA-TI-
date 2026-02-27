"use client";

import React from 'react';
import Image from 'next/image';
import '@/styles/loading.css'; // Import the new CSS

export function Loader() {
  return (
    <div className="loader-container">
      <div className="loader-logo">
        <Image 
          src="https://i.ibb.co/7ty1K4HP/Logo-Gerencia-de-TI-Cuadrado.png" 
          alt="Logo Gerencia de TI" 
          width={150} 
          height={150} 
        />
      </div>
      <h1 className="loader-title">PORTAL DE GESTIÓN TI</h1>
      <p className="loader-subtitle">INICIANDO ECOSISTEMA DE GOBERNANZA</p>
      <div className="loader-spinner"></div>
    </div>
  );
}

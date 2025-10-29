"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import React, { useState, useEffect } from 'react';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Carga dinámica de ReactQuill para que solo se ejecute en el cliente.
const ReactQuill = dynamic(() => import('react-quill'), { 
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />
});

// Componente que asegura que ReactQuill solo se renderice del lado del cliente.
export function QuillEditor(props: ReactQuillProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Este efecto solo se ejecuta en el navegador,
    // momento en el cual podemos mostrar el editor de forma segura.
    setIsClient(true);
  }, []);

  // Si no estamos en el cliente todavía, mostramos un esqueleto de carga.
  if (!isClient) {
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  // Una vez en el cliente, renderizamos el editor.
  return <ReactQuill {...props} />;
}

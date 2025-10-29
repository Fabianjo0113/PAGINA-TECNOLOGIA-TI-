"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';
import dynamic from 'next/dynamic';

// Quill no es compatible con SSR, por lo que lo cargamos dinámicamente solo en el cliente.
// Usamos un estado 'isClient' para asegurarnos de que el componente Quill solo se renderice en el navegador.
const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
  const [isClient, setIsClient] = useState(false);
  // Importamos react-quill de forma dinámica
  const ReactQuill = React.useMemo(() => dynamic(() => import('react-quill'), { ssr: false }),[]);

  useEffect(() => {
    // Este efecto se ejecuta solo en el cliente, después del montaje inicial.
    setIsClient(true);
  }, []);

  if (!isClient) {
    // Muestra un esqueleto de carga mientras se está en el servidor o antes del montaje del cliente.
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  // Una vez en el cliente, renderizamos el editor.
  // Pasamos la ref al componente importado dinámicamente.
  return <ReactQuill ref={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

"use client";

import React, { useEffect, useState } from 'react';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';

// Quill no es compatible con SSR, por lo que lo cargamos dinámicamente solo en el cliente.
// Usamos un estado 'isClient' para asegurarnos de que el componente Quill solo se renderice en el navegador.
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

export function QuillEditor(props: ReactQuillProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Este efecto solo se ejecuta en el cliente, por lo que podemos habilitar el renderizado.
    setIsClient(true);
  }, []);

  if (!isClient) {
    // Muestra un placeholder o nada mientras se está en el servidor o antes de la hidratación.
    return <div className="h-[200px] w-full bg-muted rounded-md animate-pulse" />;
  }
  
  // Una vez que sabemos que estamos en el cliente, renderizamos el editor real.
  return <ReactQuill {...props} />;
}

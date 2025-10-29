"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Importamos react-quill de forma dinámica para que solo se cargue en el cliente.
const ReactQuill = dynamic(
  () => import('react-quill'),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />
  }
);

// Este componente es un wrapper para asegurar que Quill solo se renderice en el cliente.
const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Este efecto se ejecuta solo en el cliente, después del montaje inicial.
    setIsClient(true);
  }, []);

  if (!isClient) {
    // Renderiza un esqueleto en el servidor y durante la hidratación inicial del cliente.
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  // Una vez en el cliente, renderizamos el editor.
  // Pasamos la ref al componente importado dinámicamente.
  return <ReactQuill ref={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

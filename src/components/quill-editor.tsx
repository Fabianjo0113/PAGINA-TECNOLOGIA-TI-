
"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// `react-quill` no es compatible con SSR, por lo que usamos next/dynamic.
// El uso de `forwardRef` es necesario para que react-hook-form pueda pasar la `ref` correctamente.
const ReactQuill = dynamic(
  async () => {
    const { default: RQ } = await import('react-quill');
    // eslint-disable-next-line react/display-name
    return ({ forwardedRef, ...props }: { forwardedRef: React.Ref<any> } & ReactQuillProps) => <RQ ref={forwardedRef} {...props} />;
  },
  {
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />,
  }
);

interface QuillEditorProps extends ReactQuillProps {
    // No se necesitan props adicionales por ahora
}

// Este es el componente que se usará en el resto de la aplicación.
// Maneja el estado de montaje para asegurar que Quill no se renderice en el servidor.
const QuillEditor = forwardRef<any, QuillEditorProps>((props, ref) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  return <ReactQuill forwardedRef={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

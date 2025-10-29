"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';

// Quill no es compatible con SSR, por lo que lo cargamos dinámicamente solo en el cliente.
const ReactQuill = dynamic(() => import('react-quill'), { 
  ssr: false,
  loading: () => <div className="h-[200px] w-full bg-muted rounded-md animate-pulse" />,
});

// Este componente simplemente envuelve a ReactQuill para asegurar que se cargue correctamente.
export function QuillEditor(props: ReactQuillProps) {
  return <ReactQuill {...props} />;
}

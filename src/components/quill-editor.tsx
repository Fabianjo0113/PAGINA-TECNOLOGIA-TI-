"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import React from 'react';
import type { ReactQuillProps } from 'react-quill';

// Quill no es compatible con SSR, por lo que lo cargamos dinámicamente solo en el cliente.
const ReactQuill = dynamic(
  () => import('react-quill'), 
  { ssr: false }
);

// Este componente simplemente envuelve a ReactQuill para asegurar que se cargue correctamente.
export function QuillEditor(props: ReactQuillProps) {
  return <ReactQuill {...props} />;
}

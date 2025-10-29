
"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Dynamic import for react-quill
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

// This component ensures that ReactQuill is only rendered on the client side.
export const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // This effect runs only on the client, after the component has mounted.
    setIsClient(true);
  }, []);

  if (!isClient) {
    // While on the server or during initial client-side render, show a placeholder.
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  // Once we're sure it's the client, render the actual editor.
  // Pass the ref to the dynamically imported component.
  return <ReactQuill ref={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

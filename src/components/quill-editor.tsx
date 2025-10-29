"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// `react-quill` is not SSR-compatible. We must load it dynamically.
const ReactQuill = dynamic(
  // The forwardRef is necessary to pass the ref from react-hook-form to the underlying Quill editor.
  // eslint-disable-next-line react/display-name
  forwardRef<any, ReactQuillProps>((props, ref) => {
    // We use a dynamic import for 'react-quill' itself inside the component that uses it.
    const { default: RQ } = require('react-quill');
    return <RQ ref={ref} {...props} />;
  }),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />,
  }
);


// This component ensures that ReactQuill is only rendered on the client side,
// after the component has mounted, preventing SSR-related issues.
const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }
  
  // Pass the ref to the dynamically imported component.
  return <ReactQuill forwardedRef={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

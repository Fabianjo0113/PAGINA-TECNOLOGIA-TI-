
"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// `react-quill` is not SSR-compatible. We must load it dynamically only on the client.
const ReactQuill = dynamic(
  async () => {
    const { default: RQ } = await import('react-quill');
    // The forwardRef is necessary to pass the ref from react-hook-form to the underlying Quill editor.
    // eslint-disable-next-line react/display-name
    return forwardRef<any, ReactQuillProps>((props, ref) => <RQ ref={ref} {...props} />);
  },
  {
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />,
  }
);
ReactQuill.displayName = 'ReactQuill';

// This component ensures that ReactQuill is only rendered on the client side,
// after the component has mounted, preventing SSR-related issues like the findDOMNode error.
const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <Skeleton className="h-[200px] w-full rounded-md" />;
  }

  // Once we're sure it's the client, render the actual editor.
  // Pass the ref to the dynamically imported component.
  return <ReactQuill ref={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

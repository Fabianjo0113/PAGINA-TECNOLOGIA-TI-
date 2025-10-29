"use client";

import React, { useState, useEffect, forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Use React.useMemo to prevent `dynamic` from being called on every render.
// This is key for it to work with forwardRef.
const ReactQuill = React.useMemo(() => dynamic(
  () => import('react-quill'),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />
  }
), []);


// This component wraps ReactQuill to ensure it's loaded correctly.
// forwardRef is needed to pass the ref from react-hook-form down to the editor.
const QuillEditor = forwardRef<any, ReactQuillProps>((props, ref) => {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        // This effect runs only on the client, after the initial mount.
        setIsClient(true);
    }, []);

    if (!isClient) {
        // Render a skeleton on the server and during initial client hydration.
        return <Skeleton className="h-[200px] w-full rounded-md" />;
    }

    // Once we're sure it's the client, render the actual editor.
    return <ReactQuill ref={ref} {...props} />;
});

QuillEditor.displayName = 'QuillEditor';

export { QuillEditor };

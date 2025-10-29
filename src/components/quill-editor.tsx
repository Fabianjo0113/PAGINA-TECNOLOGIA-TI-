"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Use next/dynamic to load react-quill only on the client side.
// The loading component provides a placeholder while the editor is loading.
const ReactQuill = dynamic(() => import('react-quill'), { 
    ssr: false,
    loading: () => <Skeleton className="h-[200px] w-full rounded-md" />,
});

// This component simply wraps ReactQuill to ensure it's loaded correctly.
export function QuillEditor(props: ReactQuillProps) {
  return <ReactQuill {...props} />;
}

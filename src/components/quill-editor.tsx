"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';

// Use next/dynamic to import ReactQuill without SSR
const QuillEditor = dynamic(() => import('react-quill'), { ssr: false });

// Export the dynamically imported component directly
export { QuillEditor };

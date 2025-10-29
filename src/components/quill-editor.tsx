"use client";

import React, { forwardRef } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';
import { Skeleton } from './ui/skeleton';

// Use dynamic import to load react-quill only on the client side.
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

export const QuillEditor = (props: ReactQuillProps) => {
  return <ReactQuill {...props} />;
};


"use client";

import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import type { ReactQuillProps } from 'react-quill';

const ReactQuill = dynamic(
  async () => {
    const { default: RQ } = await import('react-quill');
    // eslint-disable-next-line react/display-name
    return ({ forwardedRef, ...props }: { forwardedRef: React.Ref<any>, [key: string]: any }) => <RQ ref={forwardedRef} {...props} />;
  },
  { ssr: false }
);

export const QuillEditor: React.FC<ReactQuillProps> = (props) => {
    return <ReactQuill {...props} />;
};

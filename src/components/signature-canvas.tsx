
"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from 'react';
import SignaturePad from 'signature_pad';
import { cn } from '@/lib/utils';

interface SignatureCanvasProps
  extends React.CanvasHTMLAttributes<HTMLCanvasElement> {
  initialDataURL?: string;
}

export interface SignatureCanvasRef {
  toDataURL: (type?: string, quality?: any) => string;
  clear: () => void;
  isEmpty: () => boolean;
}

const SignatureCanvas = forwardRef<SignatureCanvasRef, SignatureCanvasProps>(
  ({ initialDataURL, className, ...props }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const signaturePadRef = useRef<SignaturePad | null>(null);
    const [isEmpty, setIsEmpty] = useState(true);

    const resizeCanvas = useCallback(() => {
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        
        // Save current signature
        const signatureData = signaturePadRef.current && !signaturePadRef.current.isEmpty() 
          ? signaturePadRef.current.toDataURL() 
          : initialDataURL;
        
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.scale(ratio, ratio);
        }
        
        if (signaturePadRef.current) {
          signaturePadRef.current.clear();
          if (signatureData) {
            signaturePadRef.current.fromDataURL(signatureData);
          }
        }
      }
    }, [initialDataURL]);
    
    useEffect(() => {
      if (canvasRef.current) {
        const signaturePad = new SignaturePad(canvasRef.current, {
          backgroundColor: 'rgb(255, 255, 255, 0)', // transparent
        });
        signaturePadRef.current = signaturePad;
        
        const handleEndStroke = () => {
            setIsEmpty(signaturePad.isEmpty());
        };

        signaturePad.addEventListener("endStroke", handleEndStroke);

        if (initialDataURL) {
          signaturePad.fromDataURL(initialDataURL);
          setIsEmpty(false);
        } else {
          setIsEmpty(true);
        }
        
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        return () => {
          window.removeEventListener('resize', resizeCanvas);
          signaturePad.off();
        };
      }
    }, [initialDataURL, resizeCanvas]);
    
    useImperativeHandle(ref, () => ({
      toDataURL: (type = 'image/png', quality = 0.95) => {
        if (!signaturePadRef.current || signaturePadRef.current.isEmpty()) return '';
        return signaturePadRef.current.toDataURL(type, quality);
      },
      clear: () => {
        if (signaturePadRef.current) {
          signaturePadRef.current.clear();
          setIsEmpty(true);
        }
      },
      isEmpty: () => signaturePadRef.current?.isEmpty() || true,
    }));

    return (
      <canvas
        ref={canvasRef}
        className={cn('bg-white rounded-md cursor-crosshair', className)}
        {...props}
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';

export default SignatureCanvas;

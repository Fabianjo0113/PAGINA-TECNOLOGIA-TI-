
"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  forwardRef,
} from 'react';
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
    const [isDrawing, setIsDrawing] = useState(false);
    const [isEmpty, setIsEmpty] = useState(true);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);

    useEffect(() => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.lineWidth = 2;
          setContext(ctx);
        }
      }
    }, []);

    useEffect(() => {
        if (context && initialDataURL) {
          const img = new Image();
          img.onload = () => {
            context.clearRect(0, 0, context.canvas.width, context.canvas.height);
            context.drawImage(img, 0, 0);
            setIsEmpty(false);
          };
          img.src = initialDataURL;
        } else if (context) {
            // Ensure canvas is clear if there's no initial URL
            context.clearRect(0, 0, context.canvas.width, context.canvas.height);
            setIsEmpty(true);
        }
    }, [context, initialDataURL]);
    

    const getCoordinates = (event: React.MouseEvent | React.TouchEvent) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      if ('touches' in event) {
        return {
          x: event.touches[0].clientX - rect.left,
          y: event.touches[0].clientY - rect.top,
        };
      }
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    };

    const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
      if ('touches' in event) {
        event.preventDefault();
      }
      if (!context) return;
      const { x, y } = getCoordinates(event);
      context.beginPath();
      context.moveTo(x, y);
      // This line ensures the drawing starts exactly at the click/touch point
      context.lineTo(x, y);
      context.stroke();
      setIsDrawing(true);
      setIsEmpty(false);
    };

    const draw = (event: React.MouseEvent | React.TouchEvent) => {
      if ('touches' in event) {
        event.preventDefault();
      }
      if (!isDrawing || !context) return;
      const { x, y } = getCoordinates(event);
      context.lineTo(x, y);
      context.stroke();
    };

    const stopDrawing = () => {
      if (!context) return;
      context.closePath();
      setIsDrawing(false);
    };

    useImperativeHandle(ref, () => ({
      toDataURL: (type = 'image/png', quality = 0.95) => {
        if (!canvasRef.current || isEmpty) return '';
        return canvasRef.current.toDataURL(type, quality);
      },
      clear: () => {
        if (context && canvasRef.current) {
          context.clearRect(
            0,
            0,
            canvasRef.current.width,
            canvasRef.current.height
          );
          setIsEmpty(true);
        }
      },
      isEmpty: () => isEmpty,
    }));

    return (
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className={cn('bg-gray-100 border border-input rounded-md cursor-crosshair', className)}
        {...props}
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';

export default SignatureCanvas;

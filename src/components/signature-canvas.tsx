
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

interface Point {
    x: number;
    y: number;
    time: number;
}

const SignatureCanvas = forwardRef<SignatureCanvasRef, SignatureCanvasProps>(
  ({ initialDataURL, className, ...props }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isEmpty, setIsEmpty] = useState(true);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);

    const lastPoint = useRef<Point | null>(null);
    const lastWidth = useRef(2.5);

    useEffect(() => {
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(ratio, ratio);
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
            context.drawImage(img, 0, 0, context.canvas.width / (window.devicePixelRatio || 1), context.canvas.height / (window.devicePixelRatio || 1));
            setIsEmpty(false);
          };
          img.src = initialDataURL;
        } else if (context) {
            context.clearRect(0, 0, context.canvas.width, context.canvas.height);
            setIsEmpty(true);
        }
    }, [context, initialDataURL]);

    const getCoordinates = (event: React.MouseEvent | React.TouchEvent) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX;
      const clientY = 'touches' in event ? event.touches[0].clientY : event.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
      if ('touches' in event) event.preventDefault();
      if (!context) return;
      const { x, y } = getCoordinates(event);
      setIsDrawing(true);
      setIsEmpty(false);
      lastPoint.current = { x, y, time: Date.now() };
    };

    const draw = (event: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing || !context || !lastPoint.current) return;
        if ('touches' in event) event.preventDefault();

        const currentPoint = { ...getCoordinates(event), time: Date.now() };
        const timeDelta = currentPoint.time - lastPoint.current.time;
        const distance = Math.sqrt(Math.pow(currentPoint.x - lastPoint.current.x, 2) + Math.pow(currentPoint.y - lastPoint.current.y, 2));

        // Velocity based on distance and time
        const velocity = distance / (timeDelta || 1);

        // A slower velocity means a thicker line
        const newWidth = Math.max(5 - velocity * 1.5, 1);
        
        context.lineWidth = (lastWidth.current + newWidth) / 2;
        
        // Use quadratic curve for smoother lines
        const midPoint = {
            x: (lastPoint.current.x + currentPoint.x) / 2,
            y: (lastPoint.current.y + currentPoint.y) / 2
        };

        context.beginPath();
        context.moveTo(lastPoint.current.x, lastPoint.current.y);
        context.quadraticCurveTo(lastPoint.current.x, lastPoint.current.y, midPoint.x, midPoint.y);
        context.stroke();
        
        lastPoint.current = currentPoint;
        lastWidth.current = newWidth;
    };

    const stopDrawing = () => {
      setIsDrawing(false);
      lastPoint.current = null;
    };

    useImperativeHandle(ref, () => ({
      toDataURL: (type = 'image/png', quality = 0.95) => {
        if (!canvasRef.current || isEmpty) return '';
        // Create a temporary canvas to draw on a white background
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvasRef.current.width;
        tempCanvas.height = canvasRef.current.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx) {
          tempCtx.fillStyle = '#FFFFFF';
          tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
          tempCtx.drawImage(canvasRef.current, 0, 0);
          return tempCanvas.toDataURL(type, quality);
        }
        return canvasRef.current.toDataURL(type, quality);
      },
      clear: () => {
        if (context && canvasRef.current) {
          context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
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

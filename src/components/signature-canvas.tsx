
"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useCallback,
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
  color?: string;
  width?: number;
}

const SignatureCanvas = forwardRef<SignatureCanvasRef, SignatureCanvasProps>(
  ({ initialDataURL, className, ...props }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isEmpty, setIsEmpty] = useState(true);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);

    const points = useRef<Point[]>([]);
    const animationFrameId = useRef<number | null>(null);


    useEffect(() => {
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(ratio, ratio);
          setContext(ctx);
        }
      }

      return () => {
        if(animationFrameId.current) {
          cancelAnimationFrame(animationFrameId.current);
        }
      }
    }, []);

    const clearCanvas = useCallback(() => {
      if (context && canvasRef.current) {
        context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        setIsEmpty(true);
      }
    }, [context]);

     useEffect(() => {
        if (context) {
          clearCanvas(); // Clear first
          if (initialDataURL) {
            const img = new Image();
            img.onload = () => {
              context.drawImage(img, 0, 0, context.canvas.width / (window.devicePixelRatio || 1), context.canvas.height / (window.devicePixelRatio || 1));
              setIsEmpty(false);
            };
            img.src = initialDataURL;
          }
        }
    }, [context, initialDataURL, clearCanvas]);

    const getCoordinates = (event: React.MouseEvent | React.TouchEvent): Point => {
      if (!canvasRef.current) return { x: 0, y: 0, time: Date.now() };
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX;
      const clientY = 'touches' in event ? event.touches[0].clientY : event.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
        time: Date.now(),
      };
    };

    const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
      if ('touches' in event) event.preventDefault();
      if (!context) return;
      setIsDrawing(true);
      setIsEmpty(false);
      points.current = [getCoordinates(event)];
      if (!isDrawing) {
        animationFrameId.current = requestAnimationFrame(renderPath);
      }
    };
    
    const renderPath = useCallback(() => {
        if (!context || !isDrawing) return;

        if (points.current.length < 2) {
            animationFrameId.current = requestAnimationFrame(renderPath);
            return;
        }

        context.lineJoin = 'round';
        context.lineCap = 'round';

        let p1 = points.current[0];
        let p2 = points.current[1];

        context.beginPath();
        context.moveTo(p1.x, p1.y);

        for (let i = 1; i < points.current.length; i++) {
            const midPoint = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
            
            const time = p2.time - p1.time;
            const distance = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
            const velocity = distance / (time || 1);
            const newWidth = Math.max(5 - velocity * 1.5, 1);
            context.lineWidth = newWidth;
            
            context.quadraticCurveTo(p1.x, p1.y, midPoint.x, midPoint.y);
            
            p1 = points.current[i];
            p2 = points.current[i + 1];
            if (!p2) break;
        }
        
        context.lineTo(p1.x, p1.y);
        context.stroke();

        animationFrameId.current = requestAnimationFrame(renderPath);
    }, [context, isDrawing]);

    const draw = (event: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        if ('touches' in event) event.preventDefault();
        points.current.push(getCoordinates(event));
    };

    const stopDrawing = () => {
      setIsDrawing(false);
      if(animationFrameId.current){
        cancelAnimationFrame(animationFrameId.current);
      }
      points.current = [];
    };

    useEffect(() => {
        if(isDrawing){
            animationFrameId.current = requestAnimationFrame(renderPath);
        } else {
            if(animationFrameId.current){
                cancelAnimationFrame(animationFrameId.current);
            }
        }
        return () => {
            if(animationFrameId.current){
                cancelAnimationFrame(animationFrameId.current);
            }
        }
    }, [isDrawing, renderPath]);

    useImperativeHandle(ref, () => ({
      toDataURL: (type = 'image/png', quality = 0.95) => {
        if (!canvasRef.current || isEmpty) return '';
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
      clear: clearCanvas,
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

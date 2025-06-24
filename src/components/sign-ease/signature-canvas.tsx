
"use client";

import React, { useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';

interface SignatureCanvasProps {
  width?: number;
  height?: number;
  lineColor?: string;
  lineWidth?: number;
  backgroundColor?: string;
  initialDataURL?: string;
  onDrawEnd?: (isEmpty: boolean) => void;
  className?: string;
}

export interface SignatureCanvasRef {
  clear: () => void;
  toDataURL: (type?: string, quality?: number) => string | undefined;
  isEmpty: () => boolean;
}

const SignatureCanvas = forwardRef<SignatureCanvasRef, SignatureCanvasProps>(
  (
    {
      width = 600,
      height = 300,
      lineColor = '#000000',
      lineWidth = 2,
      backgroundColor = '#FFFFFF',
      initialDataURL,
      onDrawEnd,
      className,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);

    const getContext = useCallback(() => {
        return canvasRef.current?.getContext('2d') || null;
    }, []);

    const clearCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = getContext();
        if (!canvas || !ctx) return;
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, [backgroundColor, getContext]);

    const isCanvasEmpty = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return true;
        // Create a blank canvas to compare against
        const blankCanvas = document.createElement('canvas');
        blankCanvas.width = canvas.width;
        blankCanvas.height = canvas.height;
        const blankCtx = blankCanvas.getContext('2d');
        if (blankCtx) {
            blankCtx.fillStyle = backgroundColor;
            blankCtx.fillRect(0, 0, blankCanvas.width, blankCanvas.height);
            return canvas.toDataURL() === blankCanvas.toDataURL();
        }
        return true;
    }, [backgroundColor]);

    // Effect for initial setup and drawing initialDataURL
    useEffect(() => {
        clearCanvas();
        if (initialDataURL) {
            const ctx = getContext();
            const canvas = canvasRef.current;
            if (!ctx || !canvas) return;

            const image = new Image();
            image.onload = () => {
                ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            };
            image.onerror = () => {
                console.error("SignatureCanvas: Failed to load initial image.");
            };
            image.src = initialDataURL;
        }
    }, [initialDataURL, width, height, clearCanvas, getContext]);

    // Effect for attaching event listeners
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const getPosition = (event: MouseEvent | TouchEvent) => {
            const rect = canvas.getBoundingClientRect();
            let clientX, clientY;

            if (typeof TouchEvent !== 'undefined' && event instanceof TouchEvent && event.touches.length > 0) {
                clientX = event.touches[0].clientX;
                clientY = event.touches[0].clientY;
            } else if (event instanceof MouseEvent) {
                clientX = event.clientX;
                clientY = event.clientY;
            } else {
                return { x: 0, y: 0 };
            }
            // Scale position to canvas resolution
            const x = (clientX - rect.left) * (canvas.width / rect.width);
            const y = (clientY - rect.top) * (canvas.height / rect.height);
            return { x, y };
        };

        const startDrawing = (event: MouseEvent | TouchEvent) => {
            const ctx = getContext();
            if (!ctx) return;
            
            isDrawingRef.current = true;
            const pos = getPosition(event);
            lastPosRef.current = pos;
    
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        };
    
        const draw = (event: MouseEvent | TouchEvent) => {
            if (!isDrawingRef.current) return;
            const ctx = getContext();
            if (!ctx) return;
            
            const pos = getPosition(event);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            lastPosRef.current = pos;
        };
    
        const stopDrawing = () => {
            if (!isDrawingRef.current) return;
            isDrawingRef.current = false;
            lastPosRef.current = null;
            if (onDrawEnd) {
                onDrawEnd(isCanvasEmpty());
            }
        };

        const handleMouseDown = (e: MouseEvent) => { e.preventDefault(); startDrawing(e); };
        const handleMouseMove = (e: MouseEvent) => { e.preventDefault(); draw(e); };
        const handleMouseUp = (e: MouseEvent) => { e.preventDefault(); stopDrawing(); };
        const handleMouseLeave = (e: MouseEvent) => { if (isDrawingRef.current) stopDrawing(); };

        const handleTouchStart = (e: TouchEvent) => { e.preventDefault(); startDrawing(e); };
        const handleTouchMove = (e: TouchEvent) => { e.preventDefault(); draw(e); };
        const handleTouchEnd = (e: TouchEvent) => { e.preventDefault(); stopDrawing(); };

        canvas.addEventListener('mousedown', handleMouseDown);
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mouseup', handleMouseUp);
        canvas.addEventListener('mouseleave', handleMouseLeave);

        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchend', handleTouchEnd);
        canvas.addEventListener('touchcancel', handleTouchEnd);

        return () => {
            canvas.removeEventListener('mousedown', handleMouseDown);
            canvas.removeEventListener('mousemove', handleMouseMove);
            canvas.removeEventListener('mouseup', handleMouseUp);
            canvas.removeEventListener('mouseleave', handleMouseLeave);
            
            canvas.removeEventListener('touchstart', handleTouchStart);
            canvas.removeEventListener('touchmove', handleTouchMove);
            canvas.removeEventListener('touchend', handleTouchEnd);
            canvas.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [getContext, lineColor, lineWidth, onDrawEnd, isCanvasEmpty]);

    useImperativeHandle(ref, () => ({
        clear: () => {
            clearCanvas();
            if (onDrawEnd) {
                onDrawEnd(true);
            }
        },
        toDataURL: (type = 'image/png', quality = 1.0) => {
            if (isCanvasEmpty()) {
                return undefined;
            }
            return canvasRef.current?.toDataURL(type, quality);
        },
        isEmpty: isCanvasEmpty,
    }));

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={className}
        style={{ touchAction: 'none', display: 'block', cursor: 'crosshair', border: '1px solid #ccc', borderRadius: '0.25rem', backgroundColor: backgroundColor }}
        aria-label="Signature drawing canvas"
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';
export default SignatureCanvas;

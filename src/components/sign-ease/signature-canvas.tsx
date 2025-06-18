
"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';

interface SignatureCanvasProps {
  width?: number;
  height?: number;
  lineColor?: string;
  lineWidth?: number;
  backgroundColor?: string;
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
      onDrawEnd,
      className,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);

    const getPosition = (event: MouseEvent | TouchEvent) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      if (event instanceof MouseEvent) {
        return {
          x: (event.clientX - rect.left) * (canvasRef.current.width / rect.width),
          y: (event.clientY - rect.top) * (canvasRef.current.height / rect.height),
        };
      } else if (event.touches && event.touches.length > 0) {
        return {
          x: (event.touches[0].clientX - rect.left) * (canvasRef.current.width / rect.width),
          y: (event.touches[0].clientY - rect.top) * (canvasRef.current.height / rect.height),
        };
      }
      return { x: 0, y: 0 };
    };

    const startDrawing = (event: MouseEvent | TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      setIsDrawing(true);
      if (!isDirty) setIsDirty(true);
      
      const pos = getPosition(event);
      lastPosRef.current = pos;

      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const draw = (event: MouseEvent | TouchEvent) => {
      if (!isDrawing || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pos = getPosition(event);
      if (!lastPosRef.current) { // Should not happen if startDrawing was called
        lastPosRef.current = pos;
        ctx.moveTo(pos.x, pos.y);
        return;
      }

      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPosRef.current = pos;
    };

    const stopDrawing = () => {
      if (!isDrawing) return;
      setIsDrawing(false);
      lastPosRef.current = null;
      if (onDrawEnd) {
        onDrawEnd(!isDirty); // Pass if the canvas is empty (not dirty)
      }
    };
    
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Set canvas background
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const handleMouseDown = (e: MouseEvent) => { e.preventDefault(); startDrawing(e); };
      const handleMouseMove = (e: MouseEvent) => { e.preventDefault(); draw(e); };
      const handleMouseUp = (e: MouseEvent) => { e.preventDefault(); stopDrawing(); };
      const handleMouseLeave = (e: MouseEvent) => { e.preventDefault(); if(isDrawing) stopDrawing(); };

      const handleTouchStart = (e: TouchEvent) => { e.preventDefault(); startDrawing(e); };
      const handleTouchMove = (e: TouchEvent) => { e.preventDefault(); draw(e); };
      const handleTouchEnd = (e: TouchEvent) => { e.preventDefault(); stopDrawing(); };

      canvas.addEventListener('mousedown', handleMouseDown);
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mouseleave', handleMouseLeave);

      canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
      canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
      canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
      canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
      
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lineColor, lineWidth, backgroundColor, isDrawing]); // Re-setup if drawing properties change, or isDrawing status changes for cleanup

    useImperativeHandle(ref, () => ({
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setIsDirty(false);
        if (onDrawEnd) {
          onDrawEnd(true); // Canvas is empty
        }
      },
      toDataURL: (type = 'image/png', quality = 1.0) => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        // Check if canvas is effectively empty (all background color)
        // This is a more robust check than just isDirty flag
        const blankCanvas = document.createElement('canvas');
        blankCanvas.width = canvas.width;
        blankCanvas.height = canvas.height;
        const blankCtx = blankCanvas.getContext('2d');
        if (blankCtx) {
            blankCtx.fillStyle = backgroundColor;
            blankCtx.fillRect(0,0, blankCanvas.width, blankCanvas.height);
            if (canvas.toDataURL(type, quality) === blankCanvas.toDataURL(type, quality)) {
                return undefined; // Return undefined if canvas is blank
            }
        }
        return canvas.toDataURL(type, quality);
      },
      isEmpty: () => {
         const canvas = canvasRef.current;
        if (!canvas) return true;
        const blankCanvas = document.createElement('canvas');
        blankCanvas.width = canvas.width;
        blankCanvas.height = canvas.height;
        const blankCtx = blankCanvas.getContext('2d');
        if (blankCtx) {
            blankCtx.fillStyle = backgroundColor;
            blankCtx.fillRect(0,0, blankCanvas.width, blankCanvas.height);
            return canvas.toDataURL() === blankCanvas.toDataURL();
        }
        return !isDirty; // Fallback to isDirty if blank canvas check fails
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={className}
        style={{ touchAction: 'none', display: 'block' }} // Added display block
        aria-label="Signature drawing canvas"
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';
export default SignatureCanvas;

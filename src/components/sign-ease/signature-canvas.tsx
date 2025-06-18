
"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';

interface SignatureCanvasProps {
  width?: number;
  height?: number;
  lineColor?: string;
  lineWidth?: number;
  backgroundColor?: string;
  initialDataURL?: string; // New prop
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
      initialDataURL, // Destructure new prop
      onDrawEnd,
      className,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);

    const getContext = () => canvasRef.current?.getContext('2d') || null;

    // Function to draw an image onto the canvas
    const drawImageFromURL = (dataURL: string) => {
      const ctx = getContext();
      if (!ctx || !canvasRef.current) return;
      const image = new Image();
      image.onload = () => {
        ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height); // Clear before drawing
        ctx.fillStyle = backgroundColor; // Re-apply background if needed after clear
        ctx.fillRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
        ctx.drawImage(image, 0, 0, canvasRef.current!.width, canvasRef.current!.height);
        setIsDirty(true);
        if (onDrawEnd) {
          onDrawEnd(false); // Canvas is not empty
        }
      };
      image.onerror = () => {
        console.error("Failed to load image for signature canvas");
      }
      image.src = dataURL;
    };
    
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = getContext();
      if (!ctx) return;

      // Set canvas background
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Load initial image if provided
      if (initialDataURL) {
        drawImageFromURL(initialDataURL);
      } else {
        // Ensure canvas is clear if no initial data
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setIsDirty(false); // Reset dirty state if cleared
      }


      const getPosition = (event: MouseEvent | TouchEvent) => {
        if (!canvasRef.current) return { x: 0, y: 0 };
        const rect = canvasRef.current.getBoundingClientRect();
        let clientX, clientY;
        if (event instanceof MouseEvent) {
          clientX = event.clientX;
          clientY = event.clientY;
        } else if (event.touches && event.touches.length > 0) {
          clientX = event.touches[0].clientX;
          clientY = event.touches[0].clientY;
        } else {
          return { x: 0, y: 0};
        }
        return {
          x: (clientX - rect.left) * (canvasRef.current.width / rect.width),
          y: (clientY - rect.top) * (canvasRef.current.height / rect.height),
        };
      };

      const startDrawing = (event: MouseEvent | TouchEvent) => {
        const currentCtx = getContext();
        if (!currentCtx) return;
  
        setIsDrawing(true);
        if (!isDirty) setIsDirty(true);
        
        const pos = getPosition(event);
        lastPosRef.current = pos;
  
        currentCtx.beginPath();
        currentCtx.moveTo(pos.x, pos.y);
      };
  
      const draw = (event: MouseEvent | TouchEvent) => {
        if (!isDrawing) return;
        const currentCtx = getContext();
        if (!currentCtx) return;
  
        const pos = getPosition(event);
        if (!lastPosRef.current) { 
          lastPosRef.current = pos;
          currentCtx.moveTo(pos.x, pos.y);
          return;
        }
  
        currentCtx.lineTo(pos.x, pos.y);
        currentCtx.stroke();
        lastPosRef.current = pos;
      };
  
      const stopDrawing = () => {
        if (!isDrawing) return;
        setIsDrawing(false);
        lastPosRef.current = null;
        if (onDrawEnd) {
          onDrawEnd(!isDirty || isEmpty()); 
        }
      };

      const handleMouseDown = (e: MouseEvent) => { e.preventDefault(); startDrawing(e); };
      const handleMouseMove = (e: MouseEvent) => { e.preventDefault(); draw(e); };
      const handleMouseUp = (e: MouseEvent) => { e.preventDefault(); stopDrawing(); };
      const handleMouseLeave = (e: MouseEvent) => { e.preventDefault(); if(isDrawing) stopDrawing(); };

      const handleTouchStart = (e: TouchEvent) => { startDrawing(e); }; // e.preventDefault() handled by touch-action CSS
      const handleTouchMove = (e: TouchEvent) => { draw(e); };
      const handleTouchEnd = (e: TouchEvent) => { stopDrawing(); };

      canvas.addEventListener('mousedown', handleMouseDown);
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mouseleave', handleMouseLeave);

      canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
      canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
      canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
      canvas.addEventListener('touchcancel', handleTouchEnd, { passive: true });
      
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
    }, [lineColor, lineWidth, backgroundColor, initialDataURL]); // Added initialDataURL to dependency array. isDrawing removed as it caused re-renders clearing canvas.

    const isEmpty = () => {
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
      return !isDirty; 
    };

    useImperativeHandle(ref, () => ({
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = getContext();
        if (!ctx) return;
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setIsDirty(false);
        if (onDrawEnd) {
          onDrawEnd(true); 
        }
      },
      toDataURL: (type = 'image/png', quality = 1.0) => {
        if (isEmpty()) return undefined;
        return canvasRef.current?.toDataURL(type, quality);
      },
      isEmpty: isEmpty,
    }));

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={className}
        style={{ touchAction: 'none', display: 'block', cursor: 'crosshair', border: '1px solid #ccc', borderRadius: '0.25rem' }}
        aria-label="Signature drawing canvas"
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';
export default SignatureCanvas;

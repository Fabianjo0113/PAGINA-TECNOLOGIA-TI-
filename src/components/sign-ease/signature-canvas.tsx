
"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react';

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
    const [isDrawing, setIsDrawing] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);

    const getContext = useCallback(() => {
      return canvasRef.current?.getContext('2d') || null;
    }, []);

    const isEmpty = useCallback(() => {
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
    }, [backgroundColor, isDirty]);

    const drawImageFromURL = useCallback((dataURL: string) => {
      const ctx = getContext();
      const canvas = canvasRef.current;
      if (!ctx || !canvas) return;
      console.log("SignatureCanvas: Drawing image from URL", dataURL.substring(0,50) + "...");

      // Clear canvas with background color first
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setIsDirty(false);

      const image = new Image();
      image.onload = () => {
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        setIsDirty(true);
        console.log("SignatureCanvas: Image loaded and drawn from URL.");
        if (onDrawEnd) {
          onDrawEnd(false);
        }
      };
      image.onerror = () => {
        console.error("SignatureCanvas: Failed to load image for signature canvas from initialDataURL. Canvas remains cleared.");
        setIsDirty(false);
        if (onDrawEnd) {
          onDrawEnd(true);
        }
      };
      image.src = dataURL;
    }, [getContext, backgroundColor, onDrawEnd]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) {
        console.error("SignatureCanvas: Canvas element not found in useEffect.");
        return;
      }
      const ctx = getContext();
      if (!ctx) {
        console.error("SignatureCanvas: Failed to get 2D context in useEffect.");
        return;
      }
      console.log(`SignatureCanvas: useEffect setup. Dimensions: ${canvas.width}x${canvas.height}. Line: ${lineColor}, ${lineWidth}px. BG: ${backgroundColor}`);

      if (initialDataURL) {
        console.log("SignatureCanvas: initialDataURL provided, attempting to draw image.");
        drawImageFromURL(initialDataURL);
      } else {
        console.log("SignatureCanvas: No initialDataURL, clearing canvas with background color.");
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setIsDirty(false);
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialDataURL, backgroundColor, lineColor, lineWidth, width, height, getContext, drawImageFromURL]); // Re-run if dimensions or core style props change

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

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
        if (rect.width === 0 || rect.height === 0) {
            console.warn("SignatureCanvas: getPosition - canvas rect width or height is zero.");
            return { x: 0, y: 0 };
        }
        const x = (clientX - rect.left) * (canvasRef.current.width / rect.width);
        const y = (clientY - rect.top) * (canvasRef.current.height / rect.height);
        // console.log(`SignatureCanvas: Pos: clientX=${clientX.toFixed(2)}, clientY=${clientY.toFixed(2)}, rectL=${rect.left.toFixed(2)}, rectT=${rect.top.toFixed(2)}, scaledX=${x.toFixed(2)}, scaledY=${y.toFixed(2)}`);
        return { x, y };
      };

      const startDrawing = (event: MouseEvent | TouchEvent) => {
        const currentCtx = getContext();
        if (!currentCtx) {
          console.error("SignatureCanvas: No context in startDrawing");
          return;
        }
        
        setIsDrawing(true);
        if (!isDirty) setIsDirty(true);
        
        const pos = getPosition(event);
        console.log(`SignatureCanvas: Start drawing at x=${pos.x.toFixed(2)}, y=${pos.y.toFixed(2)}. Style: ${lineColor}, ${lineWidth}px`);
        lastPosRef.current = pos;
  
        currentCtx.beginPath();
        currentCtx.moveTo(pos.x, pos.y);
        // Ensure drawing styles are set for the new path
        currentCtx.strokeStyle = lineColor;
        currentCtx.lineWidth = lineWidth;
        currentCtx.lineCap = 'round';
        currentCtx.lineJoin = 'round';
      };
  
      const draw = (event: MouseEvent | TouchEvent) => {
        if (!isDrawing) return;
        const currentCtx = getContext();
        if (!currentCtx) {
          console.error("SignatureCanvas: No context in draw");
          return;
        }
  
        const pos = getPosition(event);
        if (!lastPosRef.current) {
          console.warn("SignatureCanvas: draw called without lastPosRef, setting to current pos.");
          lastPosRef.current = pos;
          currentCtx.moveTo(pos.x, pos.y);
          return;
        }
        
        // console.log(`SignatureCanvas: Drawing to x=${pos.x.toFixed(2)}, y=${pos.y.toFixed(2)}`);
        currentCtx.lineTo(pos.x, pos.y);
        currentCtx.stroke(); // This makes the line visible
        lastPosRef.current = pos;
      };
  
      const stopDrawing = () => {
        if (!isDrawing) return;
        console.log("SignatureCanvas: Stop drawing.");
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

      const handleTouchStart = (e: TouchEvent) => { startDrawing(e); };
      const handleTouchMove = (e: TouchEvent) => { draw(e); };
      const handleTouchEnd = (e: TouchEvent) => { stopDrawing(); };

      console.log("SignatureCanvas: Adding event listeners.");
      canvas.addEventListener('mousedown', handleMouseDown);
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mouseleave', handleMouseLeave);

      canvas.addEventListener('touchstart', handleTouchStart, { passive: true }); // passive: true to improve scroll performance if needed, though for drawing it might not matter.
      canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
      canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
      canvas.addEventListener('touchcancel', handleTouchEnd, { passive: true });
      
      return () => {
        console.log("SignatureCanvas: Removing event listeners.");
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
    }, [getContext, lineColor, lineWidth, isDrawing, isDirty, onDrawEnd, isEmpty]);

    useImperativeHandle(ref, () => ({
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = getContext();
        if (!ctx) return;
        console.log("SignatureCanvas: Clearing canvas.");
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setIsDirty(false);
        if (onDrawEnd) {
          onDrawEnd(true);
        }
      },
      toDataURL: (type = 'image/png', quality = 1.0) => {
        if (isEmpty()) {
          console.log("SignatureCanvas: toDataURL called on empty canvas.");
          return undefined;
        }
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
        style={{ touchAction: 'none', display: 'block', cursor: 'crosshair', border: '1px solid #ccc', borderRadius: '0.25rem', backgroundColor: backgroundColor }}
        aria-label="Signature drawing canvas"
      />
    );
  }
);

SignatureCanvas.displayName = 'SignatureCanvas';
export default SignatureCanvas;


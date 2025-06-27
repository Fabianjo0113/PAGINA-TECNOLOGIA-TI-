"use client";

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, type QrCodeSuccessCallback } from 'html5-qrcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface QrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

const QrScanner = ({ isOpen, onClose, onScanSuccess }: QrScannerProps) => {
  // Use a ref for the Html5Qrcode instance to persist it across re-renders
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const readerId = "html5qr-code-full-region";

  useEffect(() => {
    // Do nothing if the dialog is not open
    if (!isOpen) {
      return;
    }

    // Reset previous errors
    setCameraError(null);

    // Use the existing instance or create a new one. This prevents re-creating it on every render.
    if (!html5QrCodeRef.current) {
      html5QrCodeRef.current = new Html5Qrcode(readerId, /* verbose= */ false);
    }
    const html5QrCode = html5QrCodeRef.current;
    
    const qrCodeSuccessCallback: QrCodeSuccessCallback = (decodedText, decodedResult) => {
        // When a QR code is scanned successfully, call the parent handler.
        // The parent handler is responsible for closing the dialog.
        onScanSuccess(decodedText);
    };

    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    // Start the camera and scanning.
    // We request the 'environment' (rear) camera, which is standard for mobile devices.
    html5QrCode.start(
        { facingMode: "environment" },
        config,
        qrCodeSuccessCallback,
        (errorMessage) => { /* Optional error callback for each failed scan, ignored here */ }
    ).catch((err) => {
        // This catch block handles critical errors during scanner initialization (e.g., camera permission denied)
        console.error("QR Scanner start failed:", err);
        setCameraError("No se pudo iniciar la cámara. Por favor, asegúrate de que tu navegador tiene permiso para acceder a la cámara y que no esté siendo usada por otra aplicación.");
    });

    // Cleanup function to stop the scanner when the component unmounts or `isOpen` becomes false
    return () => {
      // Check if the scanner is active before trying to stop it
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(error => {
          // Errors on cleanup are common if the stream is already stopped or was never started. We can safely ignore them.
        });
      }
    };
  // Rerun the effect only when `isOpen` changes to properly manage the scanner lifecycle.
  }, [isOpen, onScanSuccess]);


  return (
    <Dialog open={isOpen} onOpenChange={(openState) => { if (!openState) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escanear Código</DialogTitle>
          <DialogDescription>
            Apunta la cámara al código QR o de barras.
          </DialogDescription>
        </DialogHeader>
        {cameraError ? (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error de Cámara</AlertTitle>
            <AlertDescription>{cameraError}</AlertDescription>
          </Alert>
        ) : (
          // This div is the container where the scanner library will inject the camera feed
          <div id={readerId} style={{ width: '100%' }}></div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default QrScanner;

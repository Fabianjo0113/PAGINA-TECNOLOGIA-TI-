"use client";

import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5Qrcode, type QrCodeSuccessCallback } from 'html5-qrcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface QrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

const QrScanner = ({ isOpen, onClose, onScanSuccess }: QrScannerProps) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const readerId = "html5qr-code-full-region";

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    
    setCameraError(null); // Reset error on open

    // Request camera permission explicitly to provide better feedback
    Html5Qrcode.getCameras().then(cameras => {
      if (cameras && cameras.length) {
        // --- Initialize scanner only if camera is available ---
        const scanner = new Html5QrcodeScanner(
          readerId,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            supportedScanTypes: [],
          },
          /* verbose= */ false
        );
        scannerRef.current = scanner;

        const successCallback: QrCodeSuccessCallback = (decodedText, decodedResult) => {
            onScanSuccess(decodedText);
        };

        const errorCallback = (errorMessage: string) => { /* ignore */ };

        scanner.render(successCallback, errorCallback);
        // --- End of initialization ---
      } else {
        setCameraError("No se encontraron cámaras o el permiso fue denegado. Por favor, asegúrate de que tu navegador tiene acceso a la cámara.");
      }
    }).catch(err => {
      console.error("Error getting cameras:", err);
      setCameraError("Error al acceder a la cámara. Por favor, verifica los permisos de tu navegador.");
    });


    // Cleanup function when isOpen becomes false or component unmounts
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => {
          // This can fail if the scanner is already closing, so we can often ignore this error.
          // console.error("Failed to clear html5-qrcode-scanner on cleanup.", error);
        });
        scannerRef.current = null;
      }
    };
  }, [isOpen, onScanSuccess]);


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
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
          <div id={readerId} style={{ width: '100%' }}></div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default QrScanner;

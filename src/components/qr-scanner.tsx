"use client";

import { useEffect, useRef } from 'react';
import { Html5QrcodeScanner, type QrCodeSuccessCallback } from 'html5-qrcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface QrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

const QrScanner = ({ isOpen, onClose, onScanSuccess }: QrScannerProps) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const readerId = "html5qr-code-full-region";

  useEffect(() => {
    if (isOpen && !scannerRef.current && document.getElementById(readerId)) {
      const scanner = new Html5QrcodeScanner(
        readerId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          supportedScanTypes: [],
        },
        /* verbose= */ false
      );

      const successCallback: QrCodeSuccessCallback = (decodedText, decodedResult) => {
        if (scannerRef.current) {
          scannerRef.current.clear().catch(error => {
            console.error("Failed to clear html5-qrcode-scanner on success.", error);
          });
          scannerRef.current = null;
        }
        onScanSuccess(decodedText);
      };

      const errorCallback = (errorMessage: string) => {
        // This callback is called frequently, so we typically ignore it.
        // console.warn(`QR Code scan error: ${errorMessage}`);
      };

      scanner.render(successCallback, errorCallback);
      scannerRef.current = scanner;
    }
  }, [isOpen, onScanSuccess]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => {
          console.error("Failed to clear html5-qrcode-scanner on close.", error);
        });
        scannerRef.current = null;
      }
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escanear Código</DialogTitle>
          <DialogDescription>
            Apunta la cámara al código QR o de barras.
          </DialogDescription>
        </DialogHeader>
        <div id={readerId} style={{ width: '100%' }}></div>
      </DialogContent>
    </Dialog>
  );
};

export default QrScanner;

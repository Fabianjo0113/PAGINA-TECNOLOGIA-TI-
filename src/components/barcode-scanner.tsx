
"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';
import { Video, Loader2 } from 'lucide-react';

interface BarcodeScannerProps {
    onScan: (code: string) => void;
}

export function BarcodeScanner({ onScan }: BarcodeScannerProps) {
    const { toast } = useToast();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [hasCameraPermission, setHasCameraPermission] = useState(true);
    const [isDetectorSupported, setIsDetectorSupported] = useState(true);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!('BarcodeDetector' in window)) {
            setIsDetectorSupported(false);
            setIsLoading(false);
            return;
        }

        const getCameraPermission = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                setHasCameraPermission(true);
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (error) {
                console.error('Error accessing camera:', error);
                setHasCameraPermission(false);
                toast({
                    variant: 'destructive',
                    title: 'Acceso a la cámara denegado',
                    description: 'Por favor, habilita los permisos de cámara en tu navegador.',
                });
            } finally {
                setIsLoading(false);
            }
        };

        getCameraPermission();

        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [toast]);
    
    useEffect(() => {
        if (!hasCameraPermission || !isDetectorSupported || isLoading) return;

        // @ts-ignore
        const barcodeDetector = new BarcodeDetector({ formats: ['code_128', 'codabar', 'ean_13', 'ean_8', 'itf', 'upc_a', 'upc_e', 'qr_code'] });
        let intervalId: NodeJS.Timeout;

        const detectBarcode = async () => {
            if (videoRef.current && videoRef.current.readyState === 4) {
                try {
                    const barcodes = await barcodeDetector.detect(videoRef.current);
                    if (barcodes.length > 0) {
                        onScan(barcodes[0].rawValue);
                        clearInterval(intervalId); // Stop scanning after one successful scan
                    }
                } catch (error) {
                    console.error('Error detecting barcode:', error);
                }
            }
        };
        
        intervalId = setInterval(detectBarcode, 500);

        return () => clearInterval(intervalId);
    }, [hasCameraPermission, isDetectorSupported, onScan, isLoading]);

    if (isLoading) {
        return <div className="flex items-center justify-center h-48"><Loader2 className="h-8 w-8 animate-spin"/></div>
    }

    if (!isDetectorSupported) {
         return (
            <Alert variant="destructive">
                <Video className="h-4 w-4" />
                <AlertTitle>No Soportado</AlertTitle>
                <AlertDescription>
                    El escáner de código de barras no es compatible con este navegador. Por favor, intenta con Chrome o Edge.
                </AlertDescription>
            </Alert>
        )
    }

    if (!hasCameraPermission) {
        return (
            <Alert variant="destructive">
                <Video className="h-4 w-4" />
                <AlertTitle>Se requiere acceso a la cámara</AlertTitle>
                <AlertDescription>
                    Para escanear códigos, por favor permite el acceso a la cámara en la configuración de tu navegador.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <div className="w-full border bg-muted rounded-md overflow-hidden aspect-video">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
            <p className="text-xs text-muted-foreground mt-2 text-center">Apunta con la cámara al código de barras.</p>
        </div>
    );
}

// Add this export for the dynamic import to work correctly.
export default BarcodeScanner;

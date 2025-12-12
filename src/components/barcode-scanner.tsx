"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';
import { Video } from 'lucide-react';
import { BarcodeScanner as Scanner } from 'react-barcode-scanner';


interface BarcodeScannerProps {
    onScan: (code: string) => void;
}

export function BarcodeScanner({ onScan }: BarcodeScannerProps) {
    const { toast } = useToast();
    const [hasCameraPermission, setHasCameraPermission] = useState(true); // Assume true initially
    const [lastScanned, setLastScanned] = useState<string | null>(null);

    const handleScan = (err: any, result: any) => {
        if (result && result.text !== lastScanned) {
            const code = result.text;
            setLastScanned(code);
            onScan(code);
            toast({
                title: "Código Escaneado",
                description: `Se detectó el código: ${code}`,
            });
        }
        if (err && err.name === 'NotAllowedError') {
            if (hasCameraPermission) {
                setHasCameraPermission(false);
                toast({
                    variant: 'destructive',
                    title: 'Acceso a la cámara denegado',
                    description: 'Por favor, habilita los permisos de cámara en tu navegador para usar el escáner.',
                });
            }
        }
    };
    
    return (
        <div className="w-full">
            {!hasCameraPermission ? (
                <Alert variant="destructive">
                    <Video className="h-4 w-4" />
                    <AlertTitle>Se requiere acceso a la cámara</AlertTitle>
                    <AlertDescription>
                        Para escanear códigos, por favor permite el acceso a la cámara en la configuración de tu navegador.
                    </AlertDescription>
                </Alert>
            ) : (
                <div className="border bg-muted rounded-md overflow-hidden aspect-video">
                    <Scanner
                        onUpdate={handleScan}
                        width="100%"
                        height="100%"
                    />
                </div>
            )}
             <p className="text-xs text-muted-foreground mt-2 text-center">Apunta con la cámara al código de barras del equipo.</p>
        </div>
    );
}


"use client";
import React, { useRef } from 'react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Button } from '@/components/ui/button';

interface SignaturePadProps {
  onSave: (dataUrl: string) => void;
}

export default function SignaturePad({ onSave }: SignaturePadProps) {
    const signatureRef = useRef<SignatureCanvasRef>(null);

    const handleSave = () => {
        if (signatureRef.current && !signatureRef.current.isEmpty()) {
            const dataUrl = signatureRef.current.toDataURL();
            onSave(dataUrl);
        } else {
            alert("Por favor, proporciona una firma antes de guardar.");
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="border rounded-md p-1 bg-white">
                <SignatureCanvas ref={signatureRef} className="w-full h-[150px]" />
            </div>
            <div className="flex justify-end gap-2">
                 <Button type="button" variant="ghost" size="sm" onClick={() => signatureRef.current?.clear()}>Limpiar</Button>
                 <Button type="button" size="sm" onClick={handleSave}>Guardar Firma</Button>
            </div>
        </div>
    );
}


"use client";

import React, { useRef, useState, useEffect } from 'react';
import { useFormContext, type UseFormRegisterReturn, type Control, useController } from 'react-hook-form';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import Image from 'next/image';
import { Upload, Trash2, Pencil } from 'lucide-react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from './ui/form';

interface SignatureFieldProps {
  label: string;
  nameFieldName?: string | null;
  ccFieldName?: string | null;
  signatureFieldName: string;
  isReadOnly?: boolean;
  initialSignature?: string | null;
  isRequired?: boolean;
  control: Control<any>; 
}

export function SignatureField({
  label,
  nameFieldName,
  ccFieldName,
  signatureFieldName,
  isReadOnly = false,
  initialSignature = null,
  isRequired = false,
  control,
}: SignatureFieldProps) {
    const { field: signatureField } = useController({
        name: signatureFieldName,
        control,
        rules: { required: isRequired ? 'La firma es requerida.' : false },
    });

    const { field: nameField, fieldState: nameFieldState } = useController({
        name: nameFieldName || 'no-name-field',
        control,
        rules: { required: isRequired && !!nameFieldName ? 'El nombre es requerido.' : false },
        defaultValue: ''
    });

    const { field: ccFieldState } = useController({
        name: ccFieldName || 'no-cc-field',
        control,
        defaultValue: ''
    });

    const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
    const [uploadedSignature, setUploadedSignature] = useState<string | null>(initialSignature);
    
    useEffect(() => {
        if (signatureField.value) {
            setUploadedSignature(signatureField.value);
        } else {
            setUploadedSignature(initialSignature);
        }
    }, [signatureField.value, initialSignature]);


    const handleSaveSignature = () => {
        let firmaFinal = '';
        if (signatureMethod === 'draw') {
            firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
        } else {
            firmaFinal = uploadedSignature || '';
        }

        if (firmaFinal) {
            signatureField.onChange(firmaFinal);
        }
        setIsDialogOpen(false);
    };

    const handleClear = () => {
        signatureField.onChange('');
        setUploadedSignature(null);
        signatureCanvasRef.current?.clear();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setUploadedSignature(result);
            signatureField.onChange(result);
        };
        reader.readAsDataURL(file);
        }
    };

  if (isReadOnly) {
    return (
      <div className="space-y-1">
        <p className="font-semibold text-center text-gray-700 text-sm">{label}</p>
        {(signatureField.value && typeof signatureField.value === 'string' && signatureField.value.length > 0) ? (
          <div className="border rounded-md p-2 bg-muted flex justify-center h-[100px]">
            <Image src={signatureField.value} alt={`Firma de ${label}`} width={200} height={100} className="object-contain" />
          </div>
        ) : <div className="border rounded-md p-2 bg-muted text-center text-xs text-muted-foreground h-[100px] flex items-center justify-center">No hay firma.</div>}
        <p className="h-8 text-xs p-1 border-t text-center">{nameField.value || 'N/A'}</p>
        {ccField && <p className="h-8 text-xs p-1 border-t text-center">{ccFieldState.value || 'N/A'}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 border rounded-lg bg-background">
      <h3 className="font-semibold text-center text-foreground text-sm">{label}</h3>
      {nameFieldName && (
        <FormItem>
          <FormLabel className="text-xs">Nombre {isRequired && <span className="text-red-500">*</span>}</FormLabel>
          <FormControl>
            <Input id={nameFieldName} {...nameField} placeholder="Nombre completo" />
          </FormControl>
          <FormMessage>{nameFieldState.error?.message}</FormMessage>
        </FormItem>
      )}
      {ccFieldName && (
        <FormItem>
          <FormLabel className="text-xs">Cargo/Cédula</FormLabel>
          <FormControl>
            <Input id={ccFieldName} {...ccFieldState} placeholder="Cargo o C.C." />
          </FormControl>
        </FormItem>
      )}
      <FormItem>
        <FormLabel className="text-xs">Firma</FormLabel>
        <div className="border rounded-md p-2 min-h-[120px] flex items-center justify-center bg-muted">
            {signatureField.value ? (
            <div className="relative">
                <Image src={signatureField.value} alt="Firma" width={200} height={100} className="object-contain" />
                <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>
                <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>
            </div>
            ) : (
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>
                Agregar Firma
            </Button>
            )}
        </div>
        <FormMessage>{(control.getFieldState(signatureFieldName).error as any)?.message}</FormMessage>
      </FormItem>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar Firma</DialogTitle>
            <DialogDescription>Dibuja en el recuadro o sube una imagen de tu firma.</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="draw" onValueChange={(v) => setSignatureMethod(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2 h-9">
              <TabsTrigger value="draw" className="text-xs px-2">Dibujar Firma</TabsTrigger>
              <TabsTrigger value="upload" className="text-xs px-2">Subir Firma</TabsTrigger>
            </TabsList>
            <TabsContent value="draw">
              <div className="bg-muted border rounded-md p-1 mt-1">
                <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" initialDataURL={signatureMethod === 'draw' ? signatureField.value : undefined} />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => signatureCanvasRef.current?.clear()} className="mt-1">Limpiar</Button>
            </TabsContent>
            <TabsContent value="upload">
              <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                {uploadedSignature && signatureMethod === 'upload' ? (
                  <div className="relative">
                    <Image src={uploadedSignature} alt="Firma cargada" width={200} height={100} className="object-contain" />
                    <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => {setUploadedSignature(null); signatureField.onChange('');}}><Trash2 className="h-3 w-3"/></Button>
                  </div>
                ) : (
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-full">
                    <Upload className="mr-2 h-4 w-4" />Subir imagen
                  </Button>
                )}
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden" />
              </div>
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <Button type="button" onClick={handleSaveSignature}>Guardar Firma</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


"use client";

import React, { useRef, useState, useEffect } from 'react';
import { useFormContext, type UseFormRegisterReturn } from 'react-hook-form';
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
  nameField: UseFormRegisterReturn<string> | null;
  ccField?: UseFormRegisterReturn<string> | null;
  signatureFieldName: string;
  isReadOnly?: boolean;
  initialSignature?: string | null;
  isRequired?: boolean;
}

export function SignatureField({
  label,
  nameField,
  ccField,
  signatureFieldName,
  isReadOnly = false,
  initialSignature = null,
  isRequired = false,
}: SignatureFieldProps) {
  const formContext = useFormContext();
  const { control, setValue, watch, formState: { errors } } = formContext || {};

  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(initialSignature);
  const [currentSignature, setCurrentSignature] = useState<string | null>(initialSignature);
  
  const nameFieldNameForWatch = nameField?.name || '';
  const ccFieldNameForWatch = ccField?.name || '';
  
  const nameValue = watch ? watch(nameFieldNameForWatch) : '';
  const ccValue = ccFieldNameForWatch && watch ? watch(ccFieldNameForWatch) : undefined;

  useEffect(() => {
    setCurrentSignature(initialSignature);
    setUploadedSignature(initialSignature);
  }, [initialSignature]);

  const handleSaveSignature = () => {
    let firmaFinal = '';
    if (signatureMethod === 'draw') {
      firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
    } else {
      firmaFinal = uploadedSignature || '';
    }

    if (firmaFinal) {
      if (setValue) {
        setValue(signatureFieldName, firmaFinal, { shouldValidate: true });
      }
      setCurrentSignature(firmaFinal);
    }
    setIsDialogOpen(false);
  };

  const handleClear = () => {
    if (setValue) {
      setValue(signatureFieldName, '', { shouldValidate: true });
    }
    setCurrentSignature(null);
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
        if (setValue) {
          setValue(signatureFieldName, result, { shouldValidate: true });
        }
      };
      reader.readAsDataURL(file);
    }
  };
  
  // Use watch to get the current value of the signature field from the form state
  const watchedSignature = watch ? watch(signatureFieldName) : initialSignature;

  useEffect(() => {
      setCurrentSignature(watchedSignature || initialSignature);
  }, [watchedSignature, initialSignature]);


  if (isReadOnly) {
    return (
      <div className="space-y-1">
        <p className="font-semibold text-center text-gray-700 text-sm">{label}</p>
        {(currentSignature && typeof currentSignature === 'string' && currentSignature.length > 0) ? (
          <div className="border rounded-md p-2 bg-muted flex justify-center h-[100px]">
            <Image src={currentSignature} alt={`Firma de ${label}`} width={200} height={100} className="object-contain" />
          </div>
        ) : <div className="border rounded-md p-2 bg-muted text-center text-xs text-muted-foreground h-[100px] flex items-center justify-center">No hay firma.</div>}
        <p className="h-8 text-xs p-1 border-t text-center">{nameValue || 'N/A'}</p>
        {ccField && <p className="h-8 text-xs p-1 border-t text-center">{ccValue || 'N/A'}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-center text-gray-700 text-sm">{label}</h3>
        {nameField && control && (
            <div className="space-y-2">
                <Label htmlFor={nameFieldNameForWatch} className="text-xs">Nombre {isRequired && <span className="text-red-500">*</span>}</Label>
                <Input id={nameFieldNameForWatch} {...nameField} placeholder="Nombre completo" className="h-8 text-xs" />
                {errors[nameFieldNameForWatch] && <p className="text-xs text-red-500">{(errors[nameFieldNameForWatch] as any).message}</p>}
            </div>
        )}
        {ccField && (
            <div className="space-y-2">
            <Label htmlFor={ccFieldNameForWatch} className="text-xs">Cargo/Cédula</Label>
            <Input id={ccFieldNameForWatch} {...ccField} placeholder="Cargo o C.C." className="h-8 text-xs" />
            </div>
        )}
      <div className="space-y-2">
        <Label className="text-xs">Firma</Label>
        <div className="border rounded-md p-2 min-h-[70px] flex items-center justify-center bg-muted">
        {(currentSignature && typeof currentSignature === 'string' && currentSignature.length > 0) ? (
            <div className="relative">
            <Image src={currentSignature} alt="Firma" width={150} height={75} className="object-contain" />
            <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>
            <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>
            </div>
        ) : (
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>
            Agregar Firma
            </Button>
        )}
        </div>
      </div>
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
                <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" initialDataURL={signatureMethod === 'draw' ? currentSignature : undefined} />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => signatureCanvasRef.current?.clear()} className="mt-1">Limpiar</Button>
            </TabsContent>
            <TabsContent value="upload">
              <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                {uploadedSignature && signatureMethod === 'upload' ? (
                  <div className="relative">
                    <Image src={uploadedSignature} alt="Firma cargada" width={200} height={100} className="object-contain" />
                    <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => { setUploadedSignature(null); setValue(signatureFieldName, ''); }}><Trash2 className="h-3 w-3" /></Button>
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

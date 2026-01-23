"use client";

import { useState, useRef, useEffect } from "react";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Loader2, Upload, Camera, X } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { updateInventarioEquipo } from "@/lib/actions/inventory";
import { useLanguage } from "@/context/language-context";


interface SubirEvidenciaProps {
  activoId: string;
  initialFotoUrl?: string | null;
  onUploadSuccess: (url: string) => void;
}

export function SubirEvidencia({ activoId, initialFotoUrl, onUploadSuccess }: SubirEvidenciaProps) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialFotoUrl || null);
  const [cargando, setCargando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    setPreviewUrl(initialFotoUrl || null);
  }, [initialFotoUrl]);

  const manejarSeleccion = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArchivo(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const manejarSubida = async () => {
    if (!archivo) return;
     if (!user) {
        toast({ title: "Error", description: "Debes iniciar sesión para subir archivos.", variant: "destructive"});
        return;
    }
    
    setCargando(true);
    toast({ title: "Paso 1: Subiendo imagen...", description: "Por favor espera mientras el archivo se envía." });

    try {
      const nombreArchivo = `${Date.now()}_${archivo.name}`;
      const archivoRef = ref(storage, `evidencias/${activoId}/${nombreArchivo}`);
      
      await uploadBytes(archivoRef, archivo);
      const url = await getDownloadURL(archivoRef);
      
      toast({ title: "Paso 2: Actualizando registro...", description: "La imagen se subió, guardando la referencia.", variant: 'info' });

      const result = await updateInventarioEquipo(
        activoId,
        { fotoUrl: url, fechaEvidencia: new Date().toISOString() },
        user.uid,
        `Se actualizó la foto de evidencia del activo.`,
        { tipo_evento: 'ACTUALIZACIÓN EVIDENCIA' }
      );

      if (!result.success) {
        throw new Error(result.error || 'No se pudo actualizar el registro del inventario.');
      }

      toast({ title: "¡Éxito!", description: "Evidencia guardada y registrada correctamente.", variant: 'success' });
      onUploadSuccess(url);
      
      setArchivo(null);
      setPreviewUrl(url);
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (error: any) {
      console.error("Error subiendo evidencia:", error);
      let errorMessage = "No se pudo subir el archivo. ";
      if (error.code) {
        switch (error.code) {
          case 'storage/unauthorized':
            errorMessage += 'No tienes permiso para subir archivos aquí.';
            break;
          case 'storage/canceled':
            errorMessage += 'La subida fue cancelada.';
            break;
          case 'storage/unknown':
            errorMessage += 'Ocurrió un error desconocido en el servidor de almacenamiento.';
            break;
          default:
            errorMessage += error.message;
        }
      } else {
        errorMessage += error.message;
      }
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
    } finally {
      setCargando(false);
    }
  };
  
  const activarInput = () => {
    fileInputRef.current?.click();
  };
  
  const clearSelection = () => {
    setArchivo(null);
    setPreviewUrl(initialFotoUrl || null);
    if(fileInputRef.current) fileInputRef.current.value = "";
  }
  
  const hasUnsavedChange = archivo && previewUrl !== initialFotoUrl;

  return (
    <div className="w-full">
      <input 
        type="file" 
        accept="image/*"
        capture="environment"
        onChange={manejarSeleccion}
        ref={fileInputRef}
        className="hidden"
      />

      {previewUrl && !hasUnsavedChange && (
        <div className="relative w-full aspect-video mb-2">
            <Image src={previewUrl} alt="Vista previa" fill className="object-cover rounded-md border" />
        </div>
      )}
      
      {hasUnsavedChange && previewUrl && (
        <div className="relative w-full aspect-video mb-2">
             <Image src={previewUrl} alt="Vista previa de nueva imagen" fill className="object-cover rounded-md border-2 border-primary" />
             <Button 
                type="button"
                variant="destructive"
                size="icon"
                onClick={clearSelection}
                className="absolute top-1 right-1 h-6 w-6 rounded-full"
             >
                <X className="h-4 w-4"/>
             </Button>
        </div>
      )}

      <div className="flex gap-2">
        <Button
            type="button" 
            onClick={activarInput}
            disabled={cargando}
            variant="outline"
            className="w-full"
        >
           <Camera className="mr-2 h-4 w-4" /> 
           {initialFotoUrl ? t('change_photo') : t('take_upload_photo')}
        </Button>
        
        {hasUnsavedChange && (
          <Button 
            type="button"
            onClick={manejarSubida} 
            disabled={cargando}
            className="bg-green-600 hover:bg-green-700"
          >
            {cargando ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="h-4 w-4" />}
            {t('save')}
          </Button>
        )}
      </div>
    </div>
  );
}

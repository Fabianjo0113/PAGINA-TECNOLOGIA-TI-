
"use client";

import { useState, useRef } from "react";
import { storage, db } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, arrayUnion, Timestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Loader2, Upload, Camera, X } from "lucide-react";
import Image from "next/image";

interface SubirEvidenciaProps {
  activoId: string;
  onUploadSuccess: (url: string) => void;
}

export function SubirEvidencia({ activoId, onUploadSuccess }: SubirEvidenciaProps) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const manejarSeleccion = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArchivo(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const manejarSubida = async () => {
    if (!archivo) return;
    
    setCargando(true);
    toast({ title: "Subiendo evidencia..." });

    try {
      const nombreArchivo = `${Date.now()}_${archivo.name}`;
      const archivoRef = ref(storage, `evidencias/${activoId}/${nombreArchivo}`);
      
      await uploadBytes(archivoRef, archivo);
      const url = await getDownloadURL(archivoRef);
      
      const activoRef = doc(db, "inventario", activoId);
      await updateDoc(activoRef, {
        evidencias: arrayUnion({
            url: url,
            name: archivo.name,
            uploadedAt: Timestamp.now(),
        })
      });

      toast({ title: "¡Éxito!", description: "Evidencia guardada correctamente." });
      if (onUploadSuccess) onUploadSuccess(url);
      
      setArchivo(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (error) {
      console.error("Error subiendo evidencia:", error);
      toast({ title: "Error", description: "No se pudo subir el archivo.", variant: "destructive" });
    } finally {
      setCargando(false);
    }
  };

  const activarInput = () => {
    fileInputRef.current?.click();
  };
  
  const clearSelection = () => {
    setArchivo(null);
    setPreviewUrl(null);
    if(fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="flex flex-col gap-3 mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-muted/50">
      <h4 className="text-sm font-bold text-foreground">📸 Adjuntar Evidencia</h4>
      <input 
        type="file" 
        accept="image/*,.pdf"
        capture="environment"
        onChange={manejarSeleccion}
        ref={fileInputRef}
        className="hidden"
      />

      {previewUrl && (
        <div className="relative w-28 h-28 mx-auto">
             <Image src={previewUrl} alt="Vista previa" fill className="object-cover rounded-md border-2 border-primary" />
             <Button 
                type="button"
                variant="destructive"
                size="icon"
                onClick={clearSelection}
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
             >
                <X className="h-4 w-4"/>
             </Button>
        </div>
      )}

      <div className="flex gap-2">
        {!archivo && (
             <Button
                type="button" 
                onClick={activarInput}
                disabled={cargando}
                variant="outline"
                className="w-full flex items-center justify-center gap-2"
              >
               <Camera className="h-4 w-4" /> Tomar/Subir Foto
             </Button>
        )}
        
        {archivo && (
          <Button 
            type="button"
            onClick={manejarSubida} 
            disabled={cargando}
            className="w-full flex items-center justify-center gap-2"
          >
            {cargando ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="mr-2 h-4 w-4" />}
            {cargando ? "Subiendo..." : "Guardar Evidencia"}
          </Button>
        )}
      </div>
    </div>
  );
}

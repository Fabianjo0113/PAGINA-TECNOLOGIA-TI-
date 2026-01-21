
"use client";

import { useState, useRef } from "react";
import { storage, db } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, arrayUnion, Timestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Loader2, Upload } from "lucide-react";

interface SubirEvidenciaProps {
  activoId: string;
  onUploadSuccess: (url: string) => void;
}

export function SubirEvidencia({ activoId, onUploadSuccess }: SubirEvidenciaProps) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [cargando, setCargando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArchivo(e.target.files[0]);
    }
  };
  
  const manejarSubida = async () => {
    if (!archivo) {
      toast({ title: "Error", description: "Selecciona un archivo primero", variant: "destructive" });
      return;
    }
    
    setCargando(true);
    toast({ title: "Subiendo evidencia..." });

    try {
      const archivoRef = ref(storage, `evidencias/${activoId}/${Date.now()}_${archivo.name}`);
      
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
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (error) {
      console.error("Error subiendo evidencia:", error);
      toast({ title: "Error", description: "No se pudo subir el archivo.", variant: "destructive" });
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 mt-4 p-4 border rounded bg-gray-50 dark:bg-muted/50">
      <h4 className="text-sm font-bold text-foreground">📸 Subir Evidencia / Acta</h4>
      <div className="flex items-center gap-2">
        <Input 
          ref={fileInputRef}
          type="file" 
          accept="image/*,.pdf" 
          onChange={handleFileChange}
          className="text-xs text-muted-foreground file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
        />
        <Button 
          onClick={manejarSubida} 
          disabled={cargando || !archivo}
          size="sm"
        >
          {cargando ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="mr-2 h-4 w-4" />}
          {cargando ? "Subiendo..." : "Guardar"}
        </Button>
      </div>
      {archivo && <p className="text-xs text-muted-foreground">Archivo seleccionado: {archivo.name}</p>}
    </div>
  );
}

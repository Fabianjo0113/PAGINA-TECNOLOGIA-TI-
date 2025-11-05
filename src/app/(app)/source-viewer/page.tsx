"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PageHeader } from '@/components/page-header';

const sourceFiles = [
  // --- ACTAS ---
  { path: 'src/app/crear-acta/page.tsx', content: `
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey, EquiposEnum } from '@/lib/schema';
import { saveActa, updateActa, getActa } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import type { InventarioEquipoData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { findInventarioById } from '@/lib/actions';


function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [actaId, setActaId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);

  useEffect(() => {
    const inventarioIdParam = searchParams.get('inventarioId');
    const editActaId = searchParams.get('editId');
    setActaId(editActaId);

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let dataForForm: Partial<ActaData> = {};

      if (editActaId) {
          const actaToEdit = await getActa(editActaId);
          if (actaToEdit) {
              dataForForm = actaToEdit;
              toast({ title: "Modo Edición", description: \`Cargando borrador del acta \${actaToEdit.consecutivo || editActaId}.\` });
          } else {
              toast({ title: "Error", description: "No se pudo encontrar el borrador del acta.", variant: "destructive" });
              router.push('/actas/historial');
          }
      } else if (inventarioIdParam) {
        const mainInventoryItem = await findInventarioById(inventarioIdParam);
        
        if (mainInventoryItem) {
            toast({
                title: "Equipo Encontrado en Inventario",
                description: \`Cargando datos para el equipo de \${mainInventoryItem.usuarioAsignado}.\`,
            });
            
             const allEquipos = [{
                tipo: (mainInventoryItem.tipo?.toUpperCase() || ''),
                modelo: mainInventoryItem.modelo || '',
                serial: mainInventoryItem.serial || '',
                placa: mainInventoryItem.placa || '',
            }];

            if (mainInventoryItem.dispositivosAdicionales && mainInventoryItem.dispositivosAdicionales.length > 0) {
                mainInventoryItem.dispositivosAdicionales.forEach(p => {
                    allEquipos.push({
                        tipo: p.tipo?.toUpperCase() || '',
                        modelo: p.modelo || '',
                        serial: p.serial || '',
                        placa: p.placa || '',
                    });
                });
            }

            const prefilledHardwareTasks = Object.fromEntries(hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledConectividadTasks = Object.fromEntries(conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledCapacitacionTasks = Object.fromEntries(capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledEvidenciasTasks = Object.fromEntries(evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledComponentes = Object.fromEntries(ComponentesEnum.map(comp => [comp, true]));


            dataForForm = {
                ...dataForForm,
                nombreUsuario: mainInventoryItem.usuarioAsignado,
                cedula: mainInventoryItem.cedula,
                cargo: mainInventoryItem.cargo,
                sede: mainInventoryItem.ubicacion,
                regional: mainInventoryItem.regional,
                tel: user?.phoneNumber || '',
                equipos: allEquipos as any,
                componentes: prefilledComponentes,
                hardwareSoftwareTasks: prefilledHardwareTasks,
                conectividadTasks: prefilledConectividadTasks,
                capacitacionTasks: prefilledCapacitacionTasks,
                evidenciasTasks: prefilledEvidenciasTasks,
                firmaRecibiNombre: mainInventoryItem.usuarioAsignado,
                firmaEntregaNombre: user?.displayName || '',
            };
        } else {
             toast({
                title: "Equipo no encontrado",
                description: "No se encontró un equipo con ese ID en el inventario. Cargando formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast, router]);

  const handleSave = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
    if (!auth.currentUser) {
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const dataToSave = { ...data, status };

    const result = actaId
      ? await updateActa(actaId, dataToSave)
      : await saveActa(dataToSave);
      
    setIsLoading(false);

    if (result.success || result.id) {
        const newId = result.id || actaId;
        setActaId(newId); // Keep track of the ID for subsequent saves
        toast({
            title: status === 'Borrador' ? "Borrador Guardado" : "Acta Finalizada",
            description: status === 'Borrador' 
                ? \`El borrador del acta ha sido guardado. Puedes continuar editándolo.\`
                : \`El acta \${result.consecutivoPlaceholder || 'N/A'} ha sido guardada y finalizada.\`,
        });
        if (status === 'Finalizado') {
            router.push(\`/actas/\${newId}\`);
        }
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el acta.",
            variant: "destructive",
        });
        if (result.issues) { console.error("Validation Issues:", result.issues); }
        if (result.error) { console.error("Detailed error from save/update Acta:", result.error); }
    }
  };


  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title={actaId ? "Editar Acta de Mantenimiento" : "Nueva Acta de Mantenimiento"}
        description={actaId ? "Continúa editando tu borrador." : "Dirección Tecnología de la Información"}
      />
      <ActaForm 
        onSaveDraft={handleSave}
        onFinalize={handleSave}
        isLoading={isLoading} 
        userNameForSignature={currentUser?.displayName || ''} 
        initialData={initialData || undefined}
      />
    </div>
  );
}

export default function CreateActaPage() {
  return (
    <Suspense fallback={<CreateActaLoading />}>
      <CreateActaPageContent />
    </Suspense>
  );
}` },
  { path: 'src/lib/actions/actas.ts', content: `
'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where, writeBatch, deleteDoc, limit, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos, updateInventarioEquipo } from './inventory';
import { scheduleNextMaintenance } from './maintenance-schedule';

// Helper to convert Firestore Timestamp or other date formats to an ISO string, or null.
const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};


export async function saveActa(data: ActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ActaDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'actasConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = \`ACTA-\${String(nextConsecutivoValue).padStart(5, '0')}\`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const actaPayload = {
        ...validation.data,
        serials: (validation.data.equipos
          ?.map(eq => eq.serial?.trim())
          .filter((s): s is string => !!s && s.length > 0) || [])
          .map(s => s.toLowerCase()),
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaMantenimiento: validation.data.fechaMantenimiento ? Timestamp.fromDate(new Date(validation.data.fechaMantenimiento)) : null,
      };
      
      const newActaRef = doc(collection(db, 'actas'));
      transaction.set(newActaRef, actaPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    if (validation.data.equipos && validation.data.equipos.length > 0) {
      const allInventory = await getInventarioEquipos();
      const inventorySerials = new Map(allInventory.map(item => [item.serial?.toLowerCase(), item.id]));
      const batch = writeBatch(db);
      
      const mainDeviceTypes = ["PORTATIL", "ESCRITORIO", "TODO EN UNO"];

      for (const equipo of validation.data.equipos) {
        const serial = equipo.serial?.trim().toLowerCase();
        if (!serial) continue;
        
        const isMainDevice = mainDeviceTypes.includes(equipo.tipo.toUpperCase());
        const existingInventoryId = inventorySerials.get(serial);

        // If it's a main device, either update it or create it if it doesn't exist
        if (isMainDevice) {
            const updatePayload: any = {
                usuarioAsignado: validation.data.nombreUsuario,
                cedula: validation.data.cedula,
                regional: validation.data.sede,
            };

            if (validation.data.status === 'Finalizado') {
                updatePayload.ultimoLogin = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString();
                updatePayload.ultimoEscaneo = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString();
            }

            if (existingInventoryId) {
                // Update existing inventory item
                const inventoryRef = doc(db, 'inventario', existingInventoryId);
                batch.update(inventoryRef, updatePayload);
            } else {
                // Create new inventory item as it doesn't exist
                 const newInventoryItemRef = doc(collection(db, 'inventario'));
                 const newItemPayload = {
                    ...updatePayload,
                    tipo: equipo.tipo,
                    marca: 'Desconocido',
                    modelo: equipo.modelo || 'Desconocido',
                    serial: equipo.serial,
                    placa: equipo.placa || '',
                    nombreEquipo: \`\${equipo.tipo} - \${equipo.serial}\`,
                    estado: 'Activo',
                    createdAt: Timestamp.now(),
                    fechaCompra: new Date(),
                 };
                 batch.set(newInventoryItemRef, newItemPayload);
            }

            // Schedule next maintenance only for the primary device in the acta
            const maintenanceDate = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento as string) : new Date();
            await scheduleNextMaintenance(
                validation.data.cargo || 'N/A',
                maintenanceDate,
                validation.data.sede || 'No especificado'
            );
        }
      }
      await batch.commit();
      revalidatePath('/inventario');
    }

    revalidatePath('/actas');
    revalidatePath(\`/actas/\${newActaId}\`);
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving acta with transaction: ", error);
    return { error: \`Failed to save acta. Details: \${error.message}\` };
  }
}` },
  // --- REMISIONES ---
  { path: 'src/app/remisiones/page.tsx', content: `
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { saveRemision } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import RemisionesLoading from './loading';
import { PageHeader } from '@/components/page-header';

function CreateRemisionPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<Partial<RemisionData> | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);

  useEffect(() => {
    const origen = searchParams.get('origen');
    const destino = searchParams.get('destino');
    const elementosString = searchParams.get('elementos');
    const observaciones = searchParams.get('observaciones');
    const entregaNombre = searchParams.get('entregaNombre');
    const entregaCC = searchParams.get('entregaCC');
    
    if (destino && elementosString) {
        try {
            const elementos = JSON.parse(elementosString);
            const prefilledData: Partial<RemisionData> = {
                origen: origen || 'Bodega Principal',
                destino: destino,
                elementos: elementos,
                observaciones: observaciones || '',
                entregaNombre: entregaNombre || '',
                entregaCC: entregaCC || '',
                tiposItems: { equipos: true, otros: true }
            };
            setInitialData(prefilledData);
        } catch (e) {
            console.error("Failed to parse remision data from URL", e);
        }
    }
    setIsDataLoading(false);
  }, [searchParams]);

  const handleSubmit = async (data: RemisionData) => {
    setIsLoading(true);
    const result = await saveRemision(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Remisión Guardada",
        description: \`La remisión ha sido guardada con consecutivo: \${result.consecutivoPlaceholder || 'N/A'}\`,
      });
      router.push(\`/remisiones/historial\`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar la remisión.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues:", result.issues);
      }
       if (result.error) {
        console.error("Detailed error from saveRemision:", result.error);
      }
    }
  };

  if (isDataLoading) {
    return <RemisionesLoading />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crear Remisión"
        description={initialData ? 'Revisa y confirma la información de la remisión generada por la devolución.' : 'Completa la información para registrar un nuevo envío.'}
      />
      <RemisionForm onSubmit={handleSubmit} isLoading={isLoading} initialData={initialData || undefined} />
    </div>
  );
}

export default function CreateRemisionPage() {
    return (
        <Suspense fallback={<RemisionesLoading />}>
            <CreateRemisionPageContent />
        </Suspense>
    )
}
`},
  { path: 'src/lib/actions/remisiones.ts', content: `
'use server';

import { db } from '@/lib/firebase';
import { RemisionDataSchema, type RemisionData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

/**
 * Saves a new remission guide to Firestore.
 * @param {RemisionData} data - The remission data to save.
 * @returns {Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }>} An object with the new remission's ID, or an error.
 */
export async function saveRemision(data: RemisionData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = RemisionDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for Remision:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'remisionesConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newRemisionId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = \`REM-\${String(nextConsecutivoValue).padStart(5, '0')}\`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const remisionPayload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaSolicitud: validation.data.fechaSolicitud ? Timestamp.fromDate(new Date(validation.data.fechaSolicitud)) : Timestamp.now(),
      };

      const newRemisionRef = doc(collection(db, 'remisiones'));
      transaction.set(newRemisionRef, remisionPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newRemisionRef.id;
    });

    revalidatePath('/remisiones/historial');
    revalidatePath(\`/remisiones/\${newRemisionId}\`);
    return { id: newRemisionId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving remision with transaction: ", error);
    return { error: \`Failed to save remision. Details: \${error.message}\` };
  }
}
`},
  // --- PRÉSTAMOS ---
  { path: 'src/app/solicitud-prestamo/page.tsx', content: `
"use client";

import React, { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PrestamoEquipoDataSchema, type PrestamoEquipoData, OtrosDispositivosEnum, EscenarioPrestamoEnum } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, Save, Trash2, Loader2, Laptop, Monitor, Printer, Scan, Projector, Phone, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { savePrestamoEquipo, getUserProfile } from '@/lib/actions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
`},
  { path: 'src/lib/actions/prestamos.ts', content: `
'use server';

import { db } from '@/lib/firebase';
import { PrestamoEquipoDataSchema, type PrestamoEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

const toISOorNull = (date: any): string | null => {
    if (!date) return null; // Return null if the date is falsy
    if (date instanceof Timestamp) {
        return date.toDate().toISOString();
    }
    if (date instanceof Date) {
        return date.toISOString();
    }
    return null;
};
`},
  // --- VIÁTICOS ---
  { path: 'src/app/financiera/page.tsx', content: `
"use client";

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DollarSign, Globe, Bus, Utensils, Building, ArrowRight, Plane } from 'lucide-react';
import { cn } from '@/lib/utils';
import { viaticosData } from '@/lib/viaticos-data';
import { ScrollArea } from '@/components/ui/scroll-area';
`},
  { path: 'src/app/financiera/viaticos/page.tsx', content: `
"use client";

import { useState, useRef, Suspense } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Info } from 'lucide-react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PageHeader } from '@/components/page-header';
`},
  { path: 'src/lib/actions/viaticos.ts', content: `
'use server';

import { db } from '@/lib/firebase';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where, deleteDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { viaticosData as staticViaticosData } from '@/lib/viaticos-data';
`},
];

const SourceCodeViewer: React.FC = () => {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Código Fuente: Gestión de Operaciones"
        description="Explora el código de los diferentes módulos relacionados con la gestión de operaciones."
      />
      <Card>
        <CardContent className="p-4">
          <Accordion type="multiple" className="w-full">
            {sourceFiles.map((file, index) => (
              <AccordionItem value={\`item-\${index}\`} key={file.path}>
                <AccordionTrigger className="font-mono text-sm text-primary">{file.path}</AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-96 w-full rounded-md border bg-muted">
                    <pre className="p-4 text-xs">
                      <code>{file.content}</code>
                    </pre>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
};

export default SourceCodeViewer;

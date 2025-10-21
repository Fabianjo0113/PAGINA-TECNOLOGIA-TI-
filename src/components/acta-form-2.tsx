
"use client";

import React, { useRef, useState, useEffect } from 'react';
import { useForm, useFieldArray, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, EquiposEnum, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findLatestActaBySerial } from '@/lib/actions';
import { SignatureField } from './signature-field';

interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSubmit?: (data: ActaData) => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
}

const TaskTableComponent = ({ title, tasks, form, fieldNamePrefix, readOnly }: { title: string; tasks: string[]; form: any; fieldNamePrefix: keyof ActaData; readOnly?: boolean; }) => {
  return (
    <section className="border border-black">
      <h2 className="text-center font-semibold p-1.5 bg-gray-200 text-sm border-b border-black">{title}</h2>
      <table className="w-full text-xs">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-1 border-r border-black font-medium">Descripción</th>
            <th className="w-[70px] p-1 border-r border-black font-medium">APLICA</th>
            <th className="w-[70px] p-1 font-medium">NO APLICA</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const taskKey = sanitizeTaskKey(task);
            const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica`;
            const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica`;
            return (
              <tr key={task} className="border-t border-black">
                <td className="p-1 border-r border-black">{task}</td>
                <td className="p-1 border-r border-black text-center">
                  <FormField control={form.control} name={aplicaPath} render={({ field }) => (
                    readOnly ? (field.value ? 'X' : '') : <Checkbox checked={field.value} onCheckedChange={(checked) => { field.onChange(checked); if (checked) form.setValue(noAplicaPath, false); }} />
                  )} />
                </td>
                <td className="p-1 text-center">
                  <FormField control={form.control} name={noAplicaPath} render={({ field }) => (
                    readOnly ? (field.value ? 'X' : '') : <Checkbox checked={field.value} onCheckedChange={(checked) => { field.onChange(checked); if (checked) form.setValue(aplicaPath, false); }} />
                  )} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};


export function ActaForm2({ initialData, readOnly = false, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: initialData || {},
  });

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  
  const { watch, setValue, getValues } = form;
  const nombreUsuario = watch('nombreUsuario');
  
  useEffect(() => {
    if (!readOnly) {
      setValue('firmaRecibiNombre', nombreUsuario || '', { shouldValidate: true });
      if (userNameForSignature) {
        setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
      }
    }
  }, [nombreUsuario, userNameForSignature, setValue, readOnly]);


  useEffect(() => {
    form.reset(initialData || {});
  }, [initialData, form]);

  if (readOnly) {
    return (
        <div className="bg-white p-4 text-xs" id="acta-preview-content">
            <div className="w-full mb-2">
                 <Image src="https://i.ibb.co/JWCVcrS8/ECABEZADO.png" alt="Encabezado" width={1200} height={150} className="w-full h-auto object-contain" />
            </div>
             <p className="text-center font-bold text-xs bg-gray-100 border-y border-gray-300 py-1">
                FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
            </p>
        {/* Render read-only view of the form */}
        <div className="space-y-2 mt-2">
            <div className="grid grid-cols-12 gap-x-2">
                 <div className="col-span-5">
                    <table className="w-full border-collapse border border-black">
                        <tbody>
                            <tr>
                                <td rowSpan={2} className="w-1/3 border-r border-black bg-gray-200 font-semibold p-1 align-middle text-center">FECHA</td>
                                <td className="w-1/3 border-r border-black bg-gray-200 text-center font-semibold p-1">AÑO</td>
                                <td className="w-1/3 border-r border-black bg-gray-200 text-center font-semibold p-1">MES</td>
                                <td className="w-1/3 bg-gray-200 text-center font-semibold p-1">DIA</td>
                            </tr>
                            <tr className="h-7">
                                <td className="border-r border-black text-center p-1">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), 'yyyy') : ''}</td>
                                <td className="border-r border-black text-center p-1">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), 'MM') : ''}</td>
                                <td className="text-center p-1">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), 'dd') : ''}</td>
                            </tr>
                        </tbody>
                    </table>
                     <table className="w-full border-collapse border border-t-0 border-black">
                         <tbody>
                            <tr className="h-7">
                                <td className="w-1/3 border-r border-black bg-gray-200 font-semibold p-1">Semestre</td>
                                <td className="w-2/3 p-1">{initialData?.semestre}</td>
                            </tr>
                         </tbody>
                     </table>
                </div>
                 <div className="col-span-7">
                     <table className="w-full border-collapse border border-black text-xs">
                        <tbody>
                            <tr className="h-7">
                                <td className="w-1/4 border-r border-black bg-gray-200 font-semibold p-1">Nombre de Usuario:</td>
                                <td className="w-1/2 border-r border-black p-1">{initialData?.nombreUsuario}</td>
                                <td className="w-1/12 border-r border-black bg-gray-200 font-semibold p-1">Cédula:</td>
                                <td className="w-1/6 p-1">{initialData?.cedula}</td>
                            </tr>
                             <tr className="h-7 border-t border-black">
                                <td className="w-1/4 border-r border-black bg-gray-200 font-semibold p-1">Cargo:</td>
                                <td className="w-1/2 border-r border-black p-1">{initialData?.cargo}</td>
                                <td className="w-1/12 border-r border-black bg-gray-200 font-semibold p-1">Nivel:</td>
                                <td className="w-1/6 p-1">{initialData?.nivel}</td>
                            </tr>
                            <tr className="h-7 border-t border-black">
                                <td className="w-1/4 border-r border-black bg-gray-200 font-semibold p-1">Sede:</td>
                                <td className="w-1/3 border-r border-black p-1">{initialData?.sede}</td>
                                <td className="w-[10%] border-r border-black bg-gray-200 font-semibold p-1">Piso:</td>
                                <td className="w-[10%] border-r border-black p-1">{initialData?.piso}</td>
                                <td className="w-[10%] border-r border-black bg-gray-200 font-semibold p-1">Tel:</td>
                                <td className="p-1">{initialData?.tel}</td>
                            </tr>
                        </tbody>
                     </table>
                </div>
            </div>

            <section className="border border-black">
                <h2 className="text-center font-semibold p-1.5 bg-gray-200 text-sm border-b border-black">Datos del Equipo y dispositivos</h2>
                <table className="w-full text-xs">
                    <tbody>
                        {(initialData?.equipos || []).map((equipo, index) => (
                            <tr key={index} className="border-t border-black">
                                <td className="font-semibold p-1 border-r border-black w-32">{equipo.tipo}:</td>
                                <td className="p-1 border-r border-black"><span className="font-semibold">Modelo:</span> {equipo.modelo}</td>
                                <td className="p-1 border-r border-black"><span className="font-semibold">Serial:</span> {equipo.serial}</td>
                                <td className="p-1"><span className="font-semibold">Placa:</span> {equipo.placa}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

             <div className="grid grid-cols-2 gap-2 mt-2">
                <TaskTableComponent title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={true}/>
                <div className="space-y-2">
                    <TaskTableComponent title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={true}/>
                    <TaskTableComponent title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={true}/>
                    <TaskTableComponent title="EVIDENCIAS" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={true}/>
                </div>
            </div>

             <section className="border border-black mt-2">
                <h2 className="text-left font-semibold p-1.5 bg-gray-200 text-sm border-b border-black">OBSERVACIONES</h2>
                <p className="p-2 min-h-16 whitespace-pre-wrap">{initialData?.observaciones || 'N/A'}</p>
            </section>
            
            <section className="mt-4">
                <table className="w-full border-collapse">
                    <tbody>
                        <tr className="text-center text-sm font-semibold">
                            <td className="p-2 border border-black w-1/2">Recibí a conformidad:</td>
                            <td className="p-2 border border-black w-1/2">Entregué a conformidad:</td>
                        </tr>
                        <tr className="h-24">
                            <td className="border border-black align-middle text-center p-2">
                                {initialData?.firmaRecibiFirma && <Image src={initialData.firmaRecibiFirma} alt="Firma Recibido" width={250} height={80} className="object-contain mx-auto"/>}
                                <p className="mt-2 border-t border-gray-400 pt-1">{initialData?.firmaRecibiNombre}</p>
                            </td>
                            <td className="border border-black align-middle text-center p-2">
                                {initialData?.firmaEntregaFirma && <Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={250} height={80} className="object-contain mx-auto"/>}
                                <p className="mt-2 border-t border-gray-400 pt-1">{initialData?.firmaEntregaNombre}</p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </section>
        </div>
        <div className="w-full mt-4">
            <Image src="https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png" alt="Pie de página" width={1200} height={60} className="w-full h-auto object-contain" />
        </div>
    </div>
    );
  }

  // This part is for the editable form, which is no longer needed for the preview, but kept for the form functionality.
  return <FormProvider {...form}><form onSubmit={form.handleSubmit(handleFormSubmit)}>...</form></FormProvider>;
}

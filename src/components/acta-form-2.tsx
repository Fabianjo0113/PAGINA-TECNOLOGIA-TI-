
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
import { ActaPreview } from './acta-preview';


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSubmit?: (data: ActaData) => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
}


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
  
  const handleFormSubmit = async (formDataFromHook: ActaData) => {
    if (onSubmit) { 
      await onSubmit(formDataFromHook);
    } else {
      console.warn("ActaForm: onSubmit prop was not provided.");
    }
  };

  if (readOnly) {
    return <ActaPreview acta={initialData as ActaData & { id: string }} />;
  }

  // This part is for the editable form, which is no longer needed for the preview, but kept for the form functionality.
  return <FormProvider {...form}><form onSubmit={form.handleSubmit(handleFormSubmit)}>...</form></FormProvider>;
}

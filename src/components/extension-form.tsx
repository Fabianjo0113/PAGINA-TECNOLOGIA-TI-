"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Extension, Regional } from '@/lib/data';
import { useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const regionalGroups: Regional[] = [
    'REGIONAL SUCRE',
    'REGIONAL CORDOBA',
    'BOLIVAR SUR',
    'BOLIVAR CENTRO',
    'REGIONAL MAGDALENA',
    'REGIONAL ATLANTICO'
];

const extensionSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  department: z.string().min(1, 'El departamento es requerido'),
  extension: z.string().min(1, 'La extensión es requerida'),
  celular: z.string().min(1, 'El celular es requerido'),
  location: z.string().optional(),
  address: z.string().optional(),
  regional: z.string().min(1, 'La regional es requerida'),
  imageUrl: z.string().url('URL de imagen inválida').optional(),
});

type ExtensionFormValues = z.infer<typeof extensionSchema>;

interface ExtensionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (extension: Extension) => void;
  extension: Extension | null;
}

export function ExtensionForm({ isOpen, onClose, onSave, extension }: ExtensionFormProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ExtensionFormValues>({
    resolver: zodResolver(extensionSchema),
  });

  useEffect(() => {
    if (extension) {
      reset(extension);
    } else {
      reset({
        name: '',
        department: '',
        extension: '',
        celular: '',
        location: '',
        address: '',
        regional: 'REGIONAL SUCRE',
        imageUrl: '',
      });
    }
  }, [extension, isOpen, reset]);

  const onSubmit = (data: ExtensionFormValues) => {
    const finalExtension: Extension = {
      ...data,
      id: extension?.id || Date.now(),
      regional: data.regional as Regional,
    };
    onSave(finalExtension);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{extension ? 'Editar Extensión' : 'Agregar Nueva Extensión'}</DialogTitle>
          <DialogDescription>
            {extension ? 'Edita la información de la extensión.' : 'Completa los detalles para la nueva extensión.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">Nombre</Label>
            <Input id="name" {...register('name')} className="col-span-3" />
            {errors.name && <p className="col-span-4 text-red-500 text-sm">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="department" className="text-right">Departamento</Label>
            <Input id="department" {...register('department')} className="col-span-3" />
            {errors.department && <p className="col-span-4 text-red-500 text-sm">{errors.department.message}</p>}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="extension" className="text-right">Extensión</Label>
            <Input id="extension" {...register('extension')} className="col-span-3" />
             {errors.extension && <p className="col-span-4 text-red-500 text-sm">{errors.extension.message}</p>}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="celular" className="text-right">Celular</Label>
            <Input id="celular" {...register('celular')} className="col-span-3" />
            {errors.celular && <p className="col-span-4 text-red-500 text-sm">{errors.celular.message}</p>}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="location" className="text-right">Ubicación</Label>
            <Input id="location" {...register('location')} className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="address" className="text-right">Dirección</Label>
            <Input id="address" {...register('address')} className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
             <Label htmlFor="regional" className="text-right">Regional</Label>
             <select id="regional" {...register('regional')} className="col-span-3 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm">
                {regionalGroups.map(group => (
                  <option key={group} value={group}>{group}</option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="imageUrl" className="text-right">URL de Imagen</Label>
            <Input id="imageUrl" {...register('imageUrl')} className="col-span-3" />
            {errors.imageUrl && <p className="col-span-4 text-red-500 text-sm">{errors.imageUrl.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
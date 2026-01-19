"use client";

import { toast } from '@/hooks/use-toast';

type NotificationType = 'success' | 'error' | 'info';

/**
 * Muestra una notificación flotante profesional.
 * @param {string} mensaje - El texto a mostrar.
 * @param {'success' | 'error' | 'info'} [tipo='info'] - El tipo de notificación.
 */
export function mostrarNotificacion(mensaje: string, tipo: NotificationType = 'info') {
  let title = 'Información';
  let variant: 'success' | 'destructive' | 'info' | 'default' = 'default';

  if (tipo === 'success') {
    title = 'Éxito';
    variant = 'success';
  } else if (tipo === 'error') {
    title = 'Error';
    variant = 'destructive';
  } else if (tipo === 'info') {
    title = 'Información';
    variant = 'info';
  }

  toast({
    title: title,
    description: mensaje,
    variant: variant,
  });
}

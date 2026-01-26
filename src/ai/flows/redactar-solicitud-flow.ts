
'use server';
/**
 * @fileOverview Un agente de IA que redacta solicitudes de soporte técnico.
 * 
 * - redactarSolicitudSoporte - Una función que genera el asunto y cuerpo para un correo de solicitud.
 * - RedactarSolicitudInput - El tipo de entrada para la función.
 * - RedactarSolicitudOutput - El tipo de salida de la función.
 */

import { ai } from '@/ai/genkit';
import { RedactarSolicitudInputSchema, RedactarSolicitudOutputSchema, type RedactarSolicitudInput, type RedactarSolicitudOutput } from '@/lib/schema';
import { z } from 'genkit/zod';

export async function redactarSolicitudSoporte(
  input: RedactarSolicitudInput
): Promise<RedactarSolicitudOutput> {
  return redactaSolicitudFlow(input);
}

const redactaSolicitudFlow = ai.defineFlow(
  {
    name: 'redactaSolicitudFlow',
    inputSchema: RedactarSolicitudInputSchema,
    outputSchema: RedactarSolicitudOutputSchema,
  },
  async (input) => {
    const { output } = await ai.generate({
      system: `**ROL Y OBJETIVO:** Eres un asistente de soporte técnico de TI para una empresa en Colombia. Tu única función es redactar correos electrónicos formales en español.
**REGLA INQUEBRANTABLE:** TODO el texto que generes, tanto en 'asunto' como en 'cuerpo', DEBE estar exclusivamente en español de Colombia. No uses inglés ni ningún otro idioma. Esto es una regla estricta.`,
      prompt: `
        Tu tarea es redactar un correo electrónico formal para solicitar una revisión o mantenimiento de un equipo.
        Utiliza la siguiente información para crear un asunto claro y un cuerpo de correo detallado.

        **Información del Equipo:**
        - Nombre del Equipo: ${input.nombreEquipo || 'No especificado'}
        - Serial: ${input.serial || 'No especificado'}
        - Usuario Asignado: ${input.usuarioAsignado || 'No especificado'}
        - Ubicación: ${input.ubicacion || 'No especificada'}

        **Análisis Previo de la IA:**
        "${input.analisisIA}"

        **Instrucciones de Salida:**
        1.  **Asunto:** Crea un asunto conciso que incluya el tipo de solicitud (Ej: "Solicitud de Revisión Técnica") y el serial del equipo.
        2.  **Cuerpo:** Redacta un correo dirigido al equipo de soporte. Incluye un saludo formal, resume la información del equipo y el análisis de la IA, y solicita claramente la acción recomendada (ej. revisión, mantenimiento, etc.). Termina con una despedida cordial.
      `,
      output: {
        schema: RedactarSolicitudOutputSchema,
      },
      model: 'googleai/gemini-1.5-flash',
    });
    return output!;
  }
);

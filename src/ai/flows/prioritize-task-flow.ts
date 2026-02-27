'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const PrioritizeTaskInputSchema = z.object({
  title: z.string().describe('The title of the task.'),
  description: z.string().describe('A detailed description of the task, including equipment and location context.'),
  taskType: z.string().describe('The type of task, e.g., "MANTENIMIENTO", "REVISION".'),
  municipio: z.string().describe('The municipality where the task is located.'),
});
export type PrioritizeTaskInput = z.infer<typeof PrioritizeTaskInputSchema>;

const PrioritizeTaskOutputSchema = z.object({
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']).describe('The calculated priority for the task.'),
  reasoning: z.string().describe('A brief explanation for why this priority was chosen.'),
});
export type PrioritizeTaskOutput = z.infer<typeof PrioritizeTaskOutputSchema>;

export async function prioritizeTask(
  input: PrioritizeTaskInput
): Promise<PrioritizeTaskOutput> {
  return prioritizeTaskFlow(input);
}

const prompt = ai.definePrompt({
  name: 'prioritizeTaskPrompt',
  input: { schema: PrioritizeTaskInputSchema },
  output: { schema: PrioritizeTaskOutputSchema },
  prompt: `
    Eres un planificador experto de operaciones de TI para una empresa de salud en Colombia.
    Tu objetivo es analizar una tarea y asignarle una prioridad (BAJA, MEDIA, ALTA, URGENTE).

    **Consideraciones para la prioridad:**
    - **URGENTE:** Fallos críticos que detienen la operación de una sede completa o afectan a un gran número de usuarios. Ej: Falla de red en una oficina principal, servidor caído.
    - **ALTA:** Problemas que afectan a un servicio importante o a un usuario de alta gerencia. Mantenimientos preventivos de equipos críticos (servidores, switches principales) que están muy vencidos.
    - **MEDIA:** Mantenimientos preventivos estándar. Fallos de equipos de un solo usuario que no impiden completamente su trabajo (ej. una impresora lenta).
    - **BAJA:** Tareas no críticas, mejoras, o mantenimientos de equipos no esenciales.

    **Análisis de Contexto:**
    - **Ubicación:** Una tarea en una sede principal como Cartagena o Barranquilla puede ser más crítica que en un municipio pequeño.
    - **Tipo de Tarea:** Un "MANTENIMIENTO" preventivo suele ser de prioridad MEDIA, a menos que la descripción indique que el equipo es crítico o está fallando. Una "REVISION" por falla suele ser ALTA o URGENTE.

    **Tarea a Analizar:**
    - Título: {{{title}}}
    - Descripción: {{{description}}}
    - Tipo: {{{taskType}}}
    - Municipio: {{{municipio}}}

    **Tu Tarea:**
    1.  Analiza la información proporcionada.
    2.  Determina la prioridad más adecuada.
    3.  Proporciona una breve justificación de tu decisión.
    4.  Responde únicamente en formato JSON.
  `,
});

const prioritizeTaskFlow = ai.defineFlow(
  {
    name: 'prioritizeTaskFlow',
    inputSchema: PrioritizeTaskInputSchema,
    outputSchema: PrioritizeTaskOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);

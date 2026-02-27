
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const PrioritizeTaskInputSchema = z.object({
  title: z.string().describe('The title of the task.'),
  description: z.string().describe('A detailed description of the task, including equipment and location context.'),
  taskType: z.string().describe('The type of task, e.g., "MANTENIMIENTO", "REVISION".'),
  municipio: z.string().describe('The municipality where the task is located.'),
  technicians: z.array(z.object({
    id: z.string(),
    name: z.string(),
    location: z.string().optional(),
    regional: z.string().optional(),
  })).describe('List of available technicians with their locations.')
});
export type PrioritizeTaskInput = z.infer<typeof PrioritizeTaskInputSchema>;

const PrioritizeTaskOutputSchema = z.object({
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']).describe('The calculated priority for the task.'),
  reasoning: z.string().describe('A brief explanation for why this priority was chosen.'),
  suggestedAssigneeId: z.string().nullable().describe('The ID of the suggested technician based on location, or null if no suitable technician is found.'),
  assignmentReasoning: z.string().describe('A brief explanation for the technician suggestion.'),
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
    Tu objetivo es analizar una tarea y asignarle una prioridad y un técnico adecuado.

    **Consideraciones para la prioridad:**
    - **URGENTE:** Fallos críticos que detienen la operación de una sede completa (servidor caído, falla de red).
    - **ALTA:** Problemas que afectan a un servicio importante o a un usuario de alta gerencia. Mantenimientos preventivos de equipos críticos muy vencidos.
    - **MEDIA:** Mantenimientos preventivos estándar. Fallos de equipos de un solo usuario que no impiden completamente su trabajo.
    - **BAJA:** Tareas no críticas, mejoras, o mantenimientos de equipos no esenciales.

    **Consideraciones para la asignación de técnico:**
    - Revisa la lista de técnicos disponibles y sus ubicaciones.
    - **Prioridad 1:** Asigna al técnico cuya ubicación ('location') coincida exactamente con el 'municipio' de la tarea.
    - **Prioridad 2:** Si no hay coincidencias exactas, asigna a un técnico cuya 'regional' coincida con la región de la tarea.
    - **Prioridad 3:** Si no hay coincidencias, puedes dejarlo sin asignar (null).
    - Justifica brevemente por qué elegiste a ese técnico.

    **Tarea a Analizar:**
    - Título: {{{title}}}
    - Descripción: {{{description}}}
    - Tipo: {{{taskType}}}
    - Municipio: {{{municipio}}}
    - Técnicos Disponibles: {{json technicians}}

    **Tu Tarea:**
    1.  Analiza la información proporcionada para la tarea.
    2.  Determina la prioridad más adecuada (BAJA, MEDIA, ALTA, URGENTE).
    3.  Sugiere el ID del técnico más adecuado basándote en la ubicación.
    4.  Proporciona una breve justificación tanto para la prioridad como para la asignación.
    5.  Responde únicamente en formato JSON.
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

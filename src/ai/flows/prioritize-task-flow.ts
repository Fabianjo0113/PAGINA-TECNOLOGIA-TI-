'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const TaskInputSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  taskType: z.string().optional(),
  municipio: z.string().optional(),
  technicians: z.array(z.object({
    id: z.string(),
    name: z.string(),
    location: z.string().optional(),
    regional: z.string().optional(),
  })),
});

const TaskPriorityOutputSchema = z.object({
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']),
  suggestedAssigneeId: z.string().nullable(),
  reasoning: z.string(),
});

export const prioritizeTask = ai.defineFlow(
  {
    name: 'prioritizeTaskFlow',
    inputSchema: TaskInputSchema,
    outputSchema: TaskPriorityOutputSchema,
  },
  async (task) => {
    const techniciansList = task.technicians.map(t => `- ${t.name} (ID: ${t.id}, Ubicación: ${t.location || 'N/A'}, Regional: ${t.regional || 'N/A'})`).join('\n');

    const prompt = `
      Eres un despachador de soporte técnico experto. Dada una tarea y una lista de técnicos disponibles, tu trabajo es:
      1. Asignar una prioridad (BAJA, MEDIA, ALTA, URGENTE).
      2. Sugerir el técnico más adecuado para la tarea.
      3. Proporcionar un breve razonamiento para tu elección.

      Factores a considerar:
      - Urgencia: Fallos críticos o que afectan a muchos usuarios son más urgentes. Mantenimiento preventivo es menos urgente.
      - Ubicación: Prioriza a los técnicos que ya están en el mismo municipio o regional.
      - Disponibilidad: Asume que todos los técnicos están disponibles a menos que se indique lo contrario.

      Tarea:
      - Título: ${task.title}
      - Descripción: ${task.description || 'No proporcionada'}
      - Tipo de Tarea: ${task.taskType || 'General'}
      - Municipio de la Tarea: ${task.municipio || 'No especificado'}

      Técnicos Disponibles:
      ${techniciansList}

      Basándote en la información, devuelve un objeto JSON con la prioridad, el ID del técnico sugerido (suggestedAssigneeId), y tu razonamiento.
      Si ningún técnico parece adecuado o no hay información suficiente, puedes devolver null para suggestedAssigneeId.
    `;

    const { output } = await ai.generate({
      prompt: prompt,
      model: 'googleai/gemini-1.5-flash',
      output: {
        schema: TaskPriorityOutputSchema,
      },
      config: {
        temperature: 0.2,
      },
    });

    return output!;
  }
);

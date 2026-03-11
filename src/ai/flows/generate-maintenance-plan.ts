'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MaintenancePlanSchema, type MaintenancePlanInput } from '@/lib/schema';

export const generateMaintenancePlan = ai.defineFlow(
  {
    name: 'generateMaintenancePlanFlow',
    inputSchema: MaintenancePlanInput,
    outputSchema: MaintenancePlanSchema,
  },
  async (input) => {
    const prompt = `
      Eres un planificador de soporte técnico de TI altamente eficiente.
      Tu tarea es crear un plan de mantenimiento optimizado para un técnico que visitará el municipio de ${input.municipio}.

      Basado en la siguiente lista de equipos que requieren mantenimiento, genera un plan de acción coherente y lógico. Agrupa las tareas por tipo de equipo o ubicación si tiene sentido, y presenta el plan como una serie de pasos claros y concisos.

      Lista de Equipos:
      ${input.equipment.map(e => `- ${e.nombreEquipo} (ID: ${e.id}, Sede: ${e.ubicacion}, Usuario: ${e.usuarioAsignado})`).join('\n')}

      El resultado debe ser un plan de mantenimiento en formato JSON con un título, un resumen del plan y una lista de tareas (tasks).
      El resumen debe indicar cuántos equipos se atenderán.
      Cada tarea en la lista 'tasks' debe ser una cadena de texto describiendo la acción a realizar para un equipo específico.
    `;

    const { output } = await ai.generate({
      prompt,
      model: 'googleai/gemini-1.5-flash',
      output: {
        schema: MaintenancePlanSchema,
      },
      config: {
        temperature: 0.3,
      },
    });
    
    return output!;
  }
);

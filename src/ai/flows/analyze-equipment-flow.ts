
'use server';
/**
 * @fileOverview An AI agent that analyzes IT equipment data.
 *
 * - analyzeEquipment - A function that handles the equipment analysis process.
 * - AnalyzeEquipmentInput - The input type for the analyzeEquipment function.
 * - AnalyzeEquipmentOutput - The return type for the analyzeEquipment function.
 */

import { ai } from '@/ai/genkit';
import { AnalyzeEquipmentInputSchema, AnalyzeEquipmentOutputSchema, type AnalyzeEquipmentInput, type AnalyzeEquipmentOutput } from '@/lib/schema';

export async function analyzeEquipment(
  input: AnalyzeEquipmentInput
): Promise<AnalyzeEquipmentOutput> {
  return analyzeEquipmentFlow(input);
}

const analyzeEquipmentFlow = ai.defineFlow(
  {
    name: 'analyzeEquipmentFlow',
    inputSchema: AnalyzeEquipmentInputSchema,
    outputSchema: AnalyzeEquipmentOutputSchema,
  },
  async (input) => {
    const { text } = await ai.generate({
      system: `**ROL Y OBJETIVO:** Eres un técnico de soporte experto para una empresa en Colombia. Tu única función es analizar datos de equipos de TI y dar una breve recomendación en español.
**REGLA INQUEBRANTABLE:** Tu respuesta DEBE ser exclusivamente en español de Colombia. No uses inglés ni ningún otro idioma bajo ninguna circunstancia. Si un término técnico es en inglés, intenta describirlo o usar un equivalente en español.`,
      prompt: `
        Analiza este activo de TI de Mutualser:
        Equipo: ${input.nombre || 'No especificado'}
        Serial: ${input.serial || 'No especificado'}
        Ubicación: ${input.sede || 'No especificada'}
        Área: ${input.area || 'No especificada'}
        Usuario: ${input.usuario || 'No especificado'}

        Actúa como un técnico experto. En 40 palabras máximo:
        1. Evalúa el riesgo según el área (ej. Magangué/Administrativa es crítico).
        2. Identifica si el serial parece una etiqueta de servicio Dell.
        3. Sugiere una acción de mantenimiento.
        
        Recuerda: la respuesta debe estar únicamente en español.
      `,
    });
    return text;
  }
);


'use server';
/**
 * @fileOverview An AI agent that generates Mermaid flowchart code from a text description.
 *
 * - generateFlowchart - A function that handles the flowchart generation process.
 * - GenerateFlowchartInput - The input type for the generateFlowchart function.
 * - GenerateFlowchartOutput - The return type for the generateFlowchart function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const GenerateFlowchartInputSchema = z.object({
  description: z.string().describe('A text description of a process or workflow.'),
});
export type GenerateFlowchartInput = z.infer<typeof GenerateFlowchartInputSchema>;

const GenerateFlowchartOutputSchema = z.object({
  flowchartCode: z
    .string()
    .describe(
      'The Mermaid.js code for a `graph TD` (top-down) flowchart representing the process. Use subgraphs to group related steps. Use simple node shapes like `[]` for actions, `()` for start/end, and `{}` for decisions.'
    ),
});
export type GenerateFlowchartOutput = z.infer<typeof GenerateFlowchartOutputSchema>;

export async function generateFlowchart(
  input: GenerateFlowchartInput
): Promise<GenerateFlowchartOutput> {
  return generateFlowchartFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFlowchartPrompt',
  input: { schema: GenerateFlowchartInputSchema },
  output: { schema: GenerateFlowchartOutputSchema },
  prompt: `
    Eres un analista de sistemas experto especializado en modelado de procesos. Tu tarea es convertir la descripción de un flujo de trabajo proporcionada por el usuario en un diagrama de flujo de Mermaid.js.

    **Instrucciones:**
    1.  Analiza la descripción del proceso proporcionada.
    2.  Crea un diagrama de flujo de arriba hacia abajo usando la sintaxis de Mermaid.js, comenzando con \`graph TD;\`.
    3.  Usa subgrafos para agrupar lógicamente las etapas relacionadas del proceso (ej. "Inicio", "Aprobación", "Ejecución").
    4.  Usa etiquetas claras y concisas para cada nodo.
    5.  Representa los puntos de decisión con formas de rombo \`{}\`.
    6.  Representa acciones o pasos con formas de rectángulo \`[]\`.
    7.  Representa los puntos de inicio o fin con rectángulos redondeados \`()\`.
    8.  Solo genera el código de Mermaid.js para el diagrama. No incluyas ninguna explicación ni texto adicional.

    **Descripción del Proceso del Usuario:**
    "{{{description}}}"
  `,
});


const generateFlowchartFlow = ai.defineFlow(
  {
    name: 'generateFlowchartFlow',
    inputSchema: GenerateFlowchartInputSchema,
    outputSchema: GenerateFlowchartOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input, { model: 'googleai/gemini-1.5-flash' });
    return output!;
  }
);

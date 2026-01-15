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
    You are an expert system analyst specializing in process modeling. Your task is to convert a user's text description of a workflow into a Mermaid.js flowchart diagram.

    **Instructions:**
    1.  Analyze the provided process description.
    2.  Create a top-down flowchart using Mermaid.js syntax, starting with \`graph TD;\`.
    3.  Use subgraphs to logically group related stages of the process (e.g., "Inicio", "Aprobación", "Ejecución").
    4.  Use clear and concise labels for each node.
    5.  Represent decision points with rhombus shapes \`{}\`.
    6.  Represent actions or steps with rectangle shapes \`[]\`.
    7.  Represent start or end points with rounded rectangles \`()\`.
    8.  Only output the Mermaid.js code for the diagram. Do not include any explanations or surrounding text.

    **User's Process Description:**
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

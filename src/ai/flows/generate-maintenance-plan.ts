'use server';
/**
 * @fileOverview A maintenance planning AI agent.
 *
 * This file defines a Genkit flow that analyzes overdue equipment for a specific
 * location and generates a structured maintenance plan.
 *
 * - generateMaintenancePlan - The main function to generate the plan.
 * - MaintenancePlanInputSchema - Zod schema for the flow's input.
 * - MaintenancePlanSchema - Zod schema for the flow's structured output.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import {
  MaintenancePlanInputSchema,
  MaintenancePlanSchema,
  type MaintenancePlan,
} from '@/lib/schema';

// The AI's job is now to generate a plan from a given list of equipment.
// The component will be responsible for fetching the list first.
const maintenancePlannerPrompt = ai.definePrompt(
  {
    name: 'maintenancePlannerPrompt',
    input: { schema: MaintenancePlanInputSchema },
    output: { schema: MaintenancePlanSchema },
    system: `You are an expert IT operations planner for a large organization in Colombia. Your goal is to create a clear and actionable maintenance plan based on a list of equipment provided by the user. Always respond in Spanish.`,
    prompt: `
      Generate a maintenance plan for the municipality of {{{municipio}}}.

      The plan must be based *only* on the following list of equipment:
      {{#each equipment}}
      - {{{this.nombreEquipo}}} (Usuario: {{{this.usuarioAsignado}}}, Ubicación: {{{this.ubicacion}}}, Serial: {{{this.serial}}})
      {{/each}}

      Based on the provided list, create a comprehensive maintenance plan.
      
      Your plan should include:
      1. A 'title' for the maintenance visit, like "Plan de Mantenimiento Preventivo - {{{municipio}}}".
      2. A concise 'summary' that highlights the number of devices and the main objective of the visit. For example: "Realizar mantenimiento preventivo a 3 equipos críticos para asegurar la operatividad de la sede."
      3. A detailed list of 'tasks', where each task is a specific, actionable item focusing on one piece of equipment. For each task, mention the equipment name, its assigned user, and its specific location (area).

      **CRITICAL INSTRUCTION:** If the provided equipment list is empty, you MUST still generate a valid plan. In this case, set the 'title' to "No se requiere mantenimiento - {{{municipio}}}", the 'summary' to "No se encontraron equipos para incluir en el plan en esta ubicación.", and 'tasks' to an empty array.
    `,
  },
);

const generateMaintenancePlanFlow = ai.defineFlow(
  {
    name: 'generateMaintenancePlanFlow',
    inputSchema: MaintenancePlanInputSchema,
    outputSchema: MaintenancePlanSchema,
  },
  async (input) => {
    const llmResponse = await maintenancePlannerPrompt(input, { model: 'googleai/gemini-1.5-flash' });
    const output = llmResponse.output();

    if (!output) {
      throw new Error('The AI failed to generate a valid maintenance plan.');
    }
    
    console.log('AI Generated Plan:', JSON.stringify(output, null, 2));
    return output;
  }
);

/**
 * Public function to be called from the UI.
 * It invokes the Genkit flow and returns the generated plan.
 * @param {z.infer<typeof MaintenancePlanInputSchema>} input - The municipality and equipment list to generate a plan for.
 * @returns {Promise<MaintenancePlan>} The structured maintenance plan.
 */
export async function generateMaintenancePlan(
  input: z.infer<typeof MaintenancePlanInputSchema>
): Promise<MaintenancePlan> {
  return generateMaintenancePlanFlow(input);
}
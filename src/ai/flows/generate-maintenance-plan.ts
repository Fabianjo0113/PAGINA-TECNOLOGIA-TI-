'use server';
/**
 * @fileOverview A maintenance planning AI agent.
 *
 * This file defines a Genkit flow that analyzes overdue equipment for a specific
 * location and generates a structured maintenance plan. It uses a tool to fetch
 * the relevant equipment data from Firestore.
 *
 * - generateMaintenancePlan - The main function to generate the plan.
 * - MaintenancePlanInputSchema - Zod schema for the flow's input.
 * - MaintenancePlanSchema - Zod schema for the flow's structured output.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getOverdueEquipmentByLocation } from '@/lib/actions/maintenance-schedule';
import {
  MaintenancePlanInputSchema,
  MaintenancePlanSchema,
  OverdueEquipmentInputSchema,
  OverdueEquipmentOutputSchema,
  type MaintenancePlan,
} from '@/lib/schema';

// Define the tool that the AI can use to fetch overdue equipment data.
const getOverdueEquipmentTool = ai.defineTool(
  {
    name: 'getOverdueEquipmentByLocation',
    description:
      'Retrieves a list of IT equipment that is overdue for maintenance in a specific city or municipality.',
    input: { schema: OverdueEquipmentInputSchema },
    output: { schema: OverdueEquipmentOutputSchema },
  },
  async (input) => {
    console.log(`AI is calling getOverdueEquipmentByLocation for: ${input.municipio}`);
    const result = await getOverdueEquipmentByLocation(input.municipio);
    return { overdueItems: result.overdueItems };
  }
);

// Define the main prompt for the AI.
const maintenancePlannerPrompt = ai.definePrompt(
  {
    name: 'maintenancePlannerPrompt',
    input: { schema: MaintenancePlanInputSchema },
    output: { schema: MaintenancePlanSchema },
    system: `You are an expert IT operations planner for a large organization in Colombia. Your goal is to create a clear and actionable maintenance plan based on a list of overdue equipment provided by your tools. Always respond in Spanish.`,
    prompt: `
      Generate a maintenance plan for the municipality of {{{municipio}}}.

      Use the 'getOverdueEquipmentByLocation' tool to fetch the list of equipment that needs servicing.

      Based on the retrieved list, create a comprehensive maintenance plan.
      
      Your plan should include:
      1. A 'title' for the maintenance visit, like "Plan de Mantenimiento Preventivo - [Municipio]".
      2. A concise 'summary' that highlights the number of critical devices and the main objective of the visit.
      3. A detailed list of 'tasks', where each task is a specific, actionable item focusing on one piece of equipment. For each task, mention the equipment name, its assigned user, and its specific location (area).

      **CRITICAL INSTRUCTION:** If the list of overdue equipment returned by the tool is empty, you MUST still generate a valid plan. In this case, set the 'title' to "No se requiere mantenimiento - {{{municipio}}}", the 'summary' to "No se encontraron equipos con mantenimiento vencido en esta ubicación.", and 'tasks' to an empty array.
    `,
    tools: [getOverdueEquipmentTool],
  },
);

// Define the main flow that orchestrates the AI process.
const generateMaintenancePlanFlow = ai.defineFlow(
  {
    name: 'generateMaintenancePlanFlow',
    inputSchema: MaintenancePlanInputSchema,
    outputSchema: MaintenancePlanSchema,
  },
  async (input) => {
    const llmResponse = await maintenancePlannerPrompt(input);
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
 * @param {z.infer<typeof MaintenancePlanInputSchema>} input - The municipality to generate a plan for.
 * @returns {Promise<MaintenancePlan>} The structured maintenance plan.
 */
export async function generateMaintenancePlan(
  input: z.infer<typeof MaintenancePlanInputSchema>
): Promise<MaintenancePlan> {
  return generateMaintenancePlanFlow(input);
}

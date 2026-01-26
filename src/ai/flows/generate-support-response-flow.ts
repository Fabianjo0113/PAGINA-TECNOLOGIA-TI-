
'use server';
/**
 * @fileOverview Un agente de IA que genera guiones para atención al cliente.
 * 
 * - generateSupportResponse - Una función que crea un guion de respuesta basado en el protocolo de atención.
 * - GenerateSupportResponseInput - El tipo de entrada para la función.
 * - GenerateSupportResponseOutput - El tipo de salida de la función.
 */

import { ai } from '@/ai/genkit';
import { 
    GenerateSupportResponseInputSchema, 
    GenerateSupportResponseOutputSchema, 
    type GenerateSupportResponseInput, 
    type GenerateSupportResponseOutput 
} from '@/lib/schema';

export async function generateSupportResponse(
  input: GenerateSupportResponseInput
): Promise<GenerateSupportResponseOutput> {
  return generateSupportResponseFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSupportResponsePrompt',
  input: { schema: GenerateSupportResponseInputSchema },
  output: { schema: GenerateSupportResponseOutputSchema },
  system: `**ROL Y OBJETIVO:** Eres un experto en atención al cliente de TI para Mutualser EPS en Colombia. Tu única función es generar guiones de comunicación y puntos clave en español.
**REGLA INQUEBRANTABLE:** TODO el texto que generes, tanto en 'script' como en 'keyPoints', DEBE estar exclusivamente en español de Colombia. No uses inglés ni ningún otro idioma. Esto es una regla estricta.`,
  prompt: `
    Por favor, genera un guion de comunicación y una lista de puntos clave para el siguiente escenario, siguiendo el protocolo de la empresa.

    **Protocolo Clave:**
    - **Saludo:** Usa el saludo apropiado para el momento del día (Buenos días, Buenas tardes, Buenas noches).
    - **Identificación:** El técnico debe presentarse con su nombre y área.
    - **Referencia del Caso:** Siempre menciona el número del caso si se proporciona.
    - **Tono:** La comunicación debe ser siempre suave, clara, pausada y denotar una actitud de servicio.
    - **Trato al Usuario:** Dirígete al usuario usando "Señor/Señora" seguido de su nombre.
    - **Claridad:** Evita usar jerga técnica. Si es inevitable, explícala de forma sencilla.
    
    **Información del Escenario:**
    - **Nombre del Técnico:** {{{technicianName}}}
    - **Nombre del Usuario:** {{{userName}}}
    - **Número de Caso:** {{{caseNumber}}}
    - **Tipo de Interacción:** {{{interactionType}}}
    - **Resumen del Problema/Avance:** "{{{issueSummary}}}"
    {{#if screenshotDataUri}}
    - **Análisis de Imagen:** Analiza la siguiente captura de pantalla para entender mejor el problema.
    {{media url=screenshotDataUri}}
    {{/if}}

    **Instrucciones de Salida:**
    1.  **Script de Conversación:** Crea un guion detallado que el técnico pueda seguir, específico para el **Tipo de Interacción** ('initial_contact', 'follow_up_advances', etc.).
    2.  **Puntos Clave a Recordar:** Proporciona 2-3 recordatorios clave del protocolo.

    El resultado debe ser un objeto JSON que cumpla con el esquema de salida.
  `,
});


const generateSupportResponseFlow = ai.defineFlow(
  {
    name: 'generateSupportResponseFlow',
    inputSchema: GenerateSupportResponseInputSchema,
    outputSchema: GenerateSupportResponseOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);

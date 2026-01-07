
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

const prompt = ai.definePrompt(
  {
    name: 'generateSupportScriptPrompt',
    inputSchema: GenerateSupportResponseInputSchema,
    output: { schema: GenerateSupportResponseOutputSchema },
    prompt: `
      Eres un experto en atención al cliente de TI para Mutualser EPS. Tu tarea es generar un guion de comunicación profesional y amable para un técnico de soporte, basándote en el protocolo de la empresa y el tipo de seguimiento.

      **Protocolo Clave:**
      - **Saludo:** Usa el saludo apropiado para el momento del día.
      - **Identificación:** El técnico debe presentarse con su nombre y área.
      - **Referencia del Caso:** Siempre menciona el número del caso si se proporciona.
      - **Tono:** La comunicación debe ser siempre suave, clara, pausada y denotar una actitud de servicio.
      - **Trato al Usuario:** Dirígete al usuario usando "Señor/Señora" seguido de su nombre.
      - **Claridad:** Evita usar jerga técnica. Si es inevitable, explícala de forma sencilla.
      
      **Información para generar el guion:**
      - **Nombre del Técnico:** {{technicianName}}
      - **Nombre del Usuario:** {{userName}}
      - **Número de Caso:** {{caseNumber}}
      - **Tipo de Interacción:** {{interactionType}}
      - **Resumen del Problema/Avance:** "{{issueSummary}}"
      {{#if screenshotDataUri}}
      - **Análisis de Imagen:** Analiza la siguiente captura de pantalla para entender mejor el problema.
      {{media url=screenshotDataUri}}
      {{/if}}

      **Instrucciones para la IA:**
      1.  **Script de Conversación:** Crea un guion detallado que el técnico pueda seguir. Debe ser específico para el **Tipo de Interacción**.
          -   **initial_contact:** Un saludo inicial, presentación y pregunta sobre el problema.
          -   **follow_up_advances:** Un saludo, referencia al caso, y una explicación clara y positiva sobre los avances realizados.
          -   **follow_up_paused:** Un saludo, referencia al caso, y una explicación empática del porqué el caso está en pausa (ej. esperando respuesta de un tercero).
          -   **follow_up_escalated:** Un saludo, referencia al caso, y una notificación de que el caso ha sido escalado a otro equipo o nivel de soporte para su resolución.
          -   **follow_up_resolved:** Un saludo, referencia al caso, y la confirmación de que el problema ha sido resuelto, preguntando al usuario si puede validar la solución.
          -   **email_response:** Un correo formal siguiendo la misma lógica del tipo de interacción seleccionado.
      2.  **Puntos Clave a Recordar:** Basado en el tipo de interacción, proporciona una lista corta (2-3 puntos) de recordatorios clave del protocolo que el técnico no debe olvidar.

      El resultado debe ser un objeto JSON que cumpla con el esquema de salida.
    `,
    model: 'googleai/gemini-1.5-flash',
  }
);


const generateSupportResponseFlow = ai.defineFlow(
  {
    name: 'generateSupportResponseFlow',
    inputSchema: GenerateSupportResponseInputSchema,
    outputSchema: GenerateSupportResponseOutputSchema,
  },
  async (input) => {
    const now = new Date();
    const currentHour = now.getHours();
    let greeting = "Buenos Días";
    if (currentHour >= 12 && currentHour < 18) {
        greeting = "Buenas Tardes";
    } else if (currentHour >= 18) {
        greeting = "Buenas Noches";
    }
    
    // Using a structured prompt guarantees the JSON output format.
    const { output } = await prompt({
      ...input,
      interactionType: input.interactionType.replace(/_/g, ' '),
    });

    return output!;
  }
);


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

    const { output } = await ai.generate({
      prompt: `
        Eres un experto en atención al cliente de TI para Mutualser EPS. Tu tarea es generar un guion de comunicación profesional y amable para un técnico de soporte, basándote en el protocolo de la empresa.

        **Protocolo Clave:**
        - **Saludo:** Usa el saludo apropiado para el momento del día.
        - **Identificación:** El técnico debe presentarse con su nombre y área.
        - **Tono:** La comunicación debe ser siempre suave, clara, pausada y denotar una actitud de servicio.
        - **Trato al Usuario:** Dirígete al usuario usando "Señor/Señora" seguido de su nombre.
        - **Claridad:** Evita usar jerga técnica. Si es inevitable, explícala de forma sencilla.
        
        **Información para generar el guion:**
        - **Nombre del Técnico:** ${input.technicianName}
        - **Nombre del Usuario:** ${input.userName}
        - **Tipo de Interacción:** ${input.interactionType.replace('_', ' ')}
        - **Resumen del Problema:** "${input.issueSummary}"
        - **Momento del día (para saludo):** ${greeting}
        ${input.screenshotDataUri ? '- **Análisis de Imagen:** Analiza la siguiente captura de pantalla para entender mejor el problema.' : ''}

        ${input.screenshotDataUri ? `{{media url=screenshotDataUri}}` : ''}

        **Instrucciones para la IA:**
        1.  **Script de Conversación:** Crea un guion detallado que el técnico pueda seguir. Debe incluir:
            a. El saludo inicial correcto.
            b. La presentación del técnico.
            c. Una frase para iniciar la conversación sobre el problema, mencionando el resumen proporcionado. Si hay una imagen, haz referencia a lo que observas en ella para demostrar que la has analizado.
            d. El trato adecuado hacia el usuario (Señor/Señora).
        2.  **Puntos Clave a Recordar:** Basado en el tipo de interacción, proporciona una lista corta (2-3 puntos) de recordatorios clave del protocolo que el técnico no debe olvidar. Por ejemplo, si es "atención en persona", recordarle mantener una postura profesional. Si se necesita acceso remoto, recordarle pedir permiso.

        El resultado debe ser un objeto JSON.
      `,
      output: {
        schema: GenerateSupportResponseOutputSchema,
      },
      model: 'googleai/gemini-1.5-flash',
    });
    return output!;
  }
);


'use server';
/**
 * @fileOverview A knowledge base AI agent that answers questions based on specific webpages or provided document content.
 *
 * - queryKnowledgeBase - A function that handles querying the knowledge base.
 * - KnowledgeBaseInput - The input type for the queryKnowledgeBase function.
 * - KnowledgeBaseOutput - The return type for the queryKnowledgeBase function.
 */

import {ai} from '@/ai/genkit';
import { KnowledgeBaseInputSchema, KnowledgeBaseOutputSchema, type KnowledgeBaseInput, type KnowledgeBaseOutput } from '@/lib/schema';

const KNOWLEDGE_BASE_URLS = [
  'https://www.atlassian.com/es/itsm/knowledge-management/what-is-a-knowledge-base'
];

async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Error al obtener la página ${url}: ${response.status} ${response.statusText}`);
    }
    return await response.text();
  } catch (error) {
    console.error(`Error obteniendo contenido de la base de conocimiento desde ${url}:`, error);
    if (error instanceof Error) {
      throw new Error(`Error al obtener contenido desde ${url}. Detalles: ${error.message}`);
    }
    throw new Error(`Ocurrió un error desconocido al obtener contenido desde ${url}.`);
  }
}

export async function queryKnowledgeBase(
  input: KnowledgeBaseInput
): Promise<KnowledgeBaseOutput> {
  return knowledgeBaseFlow(input);
}

const knowledgeBaseFlow = ai.defineFlow(
  {
    name: 'knowledgeBaseFlow',
    inputSchema: KnowledgeBaseInputSchema,
    outputSchema: KnowledgeBaseOutputSchema,
  },
  async ({ query, documentContent }) => {
    try {
      let contextContent = documentContent;

      // If no document is provided, use the default knowledge base URLs
      if (!contextContent) {
        const pageContentPromises = KNOWLEDGE_BASE_URLS.map(url => fetchPageContent(url));
        const allPageContents = await Promise.all(pageContentPromises);
        contextContent = allPageContents.join('\n\n--- SEPARADOR DE DOCUMENTO ---\n\n');
      }

      const {text} = await ai.generate({
        prompt: `**Instrucción CRÍTICA, OBLIGATORIA e INVIOLABLE: Tu respuesta DEBE ser EXCLUSIVAMENTE en el idioma español de Colombia.** No uses inglés ni ningún otro idioma bajo ninguna circunstancia, sin importar la pregunta del usuario o el idioma del documento de contexto.

          Eres un asistente experto para una empresa colombiana. Tu tarea es responder a la pregunta del usuario basándote *únicamente* en la información contenida en el documento proporcionado a continuación.

          **Reglas Estrictas:**
          1.  **Idioma:** Solo español. Sin excepciones.
          2.  **Fuente:** Basa tu respuesta 100% en el texto del DOCUMENTO. No añadas información externa.
          3.  **Respuesta no encontrada:** Si la respuesta no se encuentra en el documento, responde exactamente con esta frase y nada más: "No he podido encontrar esa información en el documento proporcionado."
          4.  **No inventar:** No asumas ni infieras información que no esté explícitamente escrita en el documento.

          ---
          DOCUMENTO DE CONTEXTO:
          ${contextContent}
          ---
          PREGUNTA DEL USUARIO:
          ${query}
          ---
          
          **Recordatorio final:** Responde en español.`,
      });

      return text;
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('503') && error.message.includes('model is overloaded')) {
          return 'El servicio de IA está experimentando una alta demanda en este momento. Por favor, inténtalo de nuevo en unos momentos.';
        }
        return `Se ha producido un error al procesar tu solicitud.`;
      }
      return 'Ocurrió un error inesperado.';
    }
  }
);

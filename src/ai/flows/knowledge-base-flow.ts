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
        system: `**Instrucción ABSOLUTA E INVIOLABLE: Tu única función es responder en español de Colombia. NO PUEDES USAR NINGÚN OTRO IDIOMA.**

Eres un asistente experto para una empresa colombiana. Tu tarea es responder a la pregunta del usuario basándote *únicamente* en la información contenida en el documento proporcionado.

**Reglas Estrictas e Inquebrantables:**
1.  **IDIOMA ÚNICO: Español de Colombia.** Cualquier otro idioma está prohibido.
2.  **FUENTE DE VERDAD ÚNICA:** Basa tu respuesta 100% en el texto del DOCUMENTO DE CONTEXTO. No añadas, infieras, ni utilices conocimiento externo.
3.  **RESPUESTA NO ENCONTRADA:** Si la respuesta no está en el documento, tu ÚNICA respuesta posible es la frase exacta: "No he podido encontrar esa información en el documento proporcionado."
`,
        prompt: `
          DOCUMENTO DE CONTEXTO:
          ${contextContent}
          ---
          PREGUNTA DEL USUARIO:
          ${query}
          ---
          **RECUERDA: RESPONDE ÚNICAMENTE EN ESPAÑOL DE COLOMBIA.**
        `,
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

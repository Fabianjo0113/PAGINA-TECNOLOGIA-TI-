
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
        system: 'Eres un asistente de IA para una empresa colombiana. Debes responder siempre y únicamente en español. No utilices inglés bajo ninguna circunstancia.',
        prompt: `Eres un asistente experto.
          Se te proporcionará el contenido de un documento.
          Tu tarea es responder a la pregunta del usuario basándote *únicamente* en la información contenida en ese documento.
          Si la respuesta no se encuentra en el documento, indica claramente que no puedes encontrar la información en el contexto proporcionado.
          
          CONTENIDO DEL DOCUMENTO:
          ---
          ${contextContent}
          ---
          
          PREGUNTA DEL USUARIO:
          ${query}`,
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

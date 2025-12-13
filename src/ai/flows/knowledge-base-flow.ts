'use server';
/**
 * @fileOverview A knowledge base AI agent that answers questions based on specific webpages or provided document content.
 *
 * - queryKnowledgeBase - A function that handles querying the knowledge base.
 * - KnowledgeBaseInput - The input type for the queryKnowledgeBase function.
 * - KnowledgeBaseOutput - The return type for the queryKnowledgeBase function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const KnowledgeBaseInputSchema = z.object({
  query: z.string(),
  documentContent: z.string().optional(),
});
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;

const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;

const KNOWLEDGE_BASE_URLS = [
  'https://www.atlassian.com/es/itsm/knowledge-management/what-is-a-knowledge-base'
];

async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch page ${url}: ${response.status} ${response.statusText}`);
    }
    return await response.text();
  } catch (error) {
    console.error(`Error fetching knowledge base content from ${url}:`, error);
    if (error instanceof Error) {
      throw new Error(`Error fetching content from ${url}. Details: ${error.message}`);
    }
    throw new Error(`An unknown error occurred while fetching content from ${url}.`);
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
        prompt: `You are an expert assistant. You will be given the content of a document.
            Your task is to answer the user's question based *only* on the information contained within that document.
            If the answer is not in the document, state that you cannot find the information in the provided context.
            
            DOCUMENT CONTENT:
            ---
            ${contextContent}
            ---
            
            USER'S QUESTION:
            ${query}`,
      });

      return text;
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('503') && error.message.includes('model is overloaded')) {
          return 'El servicio de IA está experimentando una alta demanda en este momento. Por favor, inténtalo de nuevo en unos momentos.';
        }
        return `Error al procesar la solicitud: ${error.message}`;
      }
      return 'Ocurrió un error inesperado.';
    }
  }
);

'use server';
/**
 * @fileOverview A knowledge base AI agent that answers questions based on a specific webpage.
 *
 * - queryKnowledgeBase - A function that handles querying the knowledge base.
 * - KnowledgeBaseInput - The input type for the queryKnowledgeBase function.
 * - KnowledgeBaseOutput - The return type for the queryKnowledgeBase function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const KnowledgeBaseInputSchema = z.string();
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;

const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;

const KNOWLEDGE_BASE_URL =
  'https://mutualsereps.atlassian.net/wiki/spaces/MDS/pages/3012198509/TI-MA-003+Configurar+VPN';

async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          'Could not access the knowledge base URL. The page might be private and require a login.'
        );
      }
      throw new Error(
        `Failed to fetch page: ${response.status} ${response.statusText}`
      );
    }
    return await response.text();
  } catch (error) {
    console.error('Error fetching knowledge base content:', error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(
      'An unknown error occurred while fetching the knowledge base content.'
    );
  }
}

export async function queryKnowledgeBase(
  query: KnowledgeBaseInput
): Promise<KnowledgeBaseOutput> {
  return knowledgeBaseFlow(query);
}

const knowledgeBaseFlow = ai.defineFlow(
  {
    name: 'knowledgeBaseFlow',
    inputSchema: KnowledgeBaseInputSchema,
    outputSchema: KnowledgeBaseOutputSchema,
  },
  async query => {
    try {
      const pageContent = await fetchPageContent(KNOWLEDGE_BASE_URL);

      const {text} = await ai.generate({
        prompt: `You are an expert assistant. You will be given the HTML content of a knowledge base article.
            Your task is to answer the user's question based *only* on the information contained within that HTML document.
            Ignore HTML tags and focus on the textual content. If the answer is not in the document, state that you cannot find the information in the provided context.
            
            DOCUMENT HTML:
            ---
            ${pageContent}
            ---
            
            USER'S QUESTION:
            ${query}`,
      });

      return text;
    } catch (error) {
      if (error instanceof Error) {
        return `Error al procesar la solicitud: ${error.message}`;
      }
      return 'Ocurrió un error inesperado.';
    }
  }
);

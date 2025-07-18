'use server';
/**
 * @fileOverview A knowledge base AI agent that answers questions based on specific webpages.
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

// Changed to an array to support multiple sources
const KNOWLEDGE_BASE_URLS = [
  'https://www.atlassian.com/es/itsm/knowledge-management/what-is-a-knowledge-base'
];

async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          `Could not access the knowledge base URL: ${url}. The page might be private and require a login.`
        );
      }
      throw new Error(
        `Failed to fetch page ${url}: ${response.status} ${response.statusText}`
      );
    }
    // Get the text content from the HTML to provide cleaner data to the model
    return await response.text();
  } catch (error) {
    console.error(`Error fetching knowledge base content from ${url}:`, error);
    if (error instanceof Error) {
      // Re-throwing to be caught in the flow and reported to the user
      throw new Error(`Error fetching content from ${url}. Details: ${error.message}`);
    }
    throw new Error(
      `An unknown error occurred while fetching content from ${url}.`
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
      // Fetch content from all configured URLs in parallel
      const pageContentPromises = KNOWLEDGE_BASE_URLS.map(url => fetchPageContent(url));
      const allPageContents = await Promise.all(pageContentPromises);
      
      // Join the content from all pages, separated by a clear marker
      const combinedContent = allPageContents.join('\n\n--- SEPARADOR DE DOCUMENTO ---\n\n');

      const {text} = await ai.generate({
        prompt: `You are an expert assistant. You will be given the HTML content of one or more knowledge base articles.
            Your task is to answer the user's question based *only* on the information contained within that HTML document.
            Ignore HTML tags and focus on the textual content. If the answer is not in the document, state that you cannot find the information in the provided context.
            
            DOCUMENT HTML:
            ---
            ${combinedContent}
            ---
            
            USER'S QUESTION:
            ${query}`,
      });

      return text;
    } catch (error) {
      // Specific check for the 503 overload error to provide a user-friendly message.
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


'use server';

/**
 * @fileOverview Signature analysis AI agent.
 *
 * - analyzeSignature - A function that handles the signature analysis process.
 * - SignatureAnalysisInput - The input type for the analyzeSignature function.
 * - SignatureAnalysisOutput - The return type for the analyzeSignature function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SignatureAnalysisInputSchema = z.object({
  signatureDataUri: z
    .string()
    .describe(
      'A drawing of a signature, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
});
export type SignatureAnalysisInput = z.infer<typeof SignatureAnalysisInputSchema>;

const SignatureAnalysisOutputSchema = z.object({
  authenticity: z.object({
    isValid: z.boolean().describe('Whether or not the signature is valid.'),
    problems: z.string().describe('A description of the problems with the signature, if any.'),
  }),
});
export type SignatureAnalysisOutput = z.infer<typeof SignatureAnalysisOutputSchema>;

export async function analyzeSignature(input: SignatureAnalysisInput): Promise<SignatureAnalysisOutput> {
  return analyzeSignatureFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeSignaturePrompt',
  input: {schema: SignatureAnalysisInputSchema},
  output: {schema: SignatureAnalysisOutputSchema},
  prompt: `You are an expert signature analyst specializing in verifying the authenticity of signatures.

You will use this information to analyze the signature and determine its authenticity. You will make a determination as to whether the signature is valid or not, and what is wrong with it, and set the isValid output field appropriately.

Use the following as the primary source of information about the signature.

Signature: {{media url=signatureDataUri}}`,
});

const analyzeSignatureFlow = ai.defineFlow(
  {
    name: 'analyzeSignatureFlow',
    inputSchema: SignatureAnalysisInputSchema,
    outputSchema: SignatureAnalysisOutputSchema,
  },
  async (input: SignatureAnalysisInput): Promise<SignatureAnalysisOutput> => {
    try {
      const { output } = await prompt(input);
      if (!output) {
        return {
          authenticity: {
            isValid: false,
            problems: 'AI analysis failed to produce a result. Please try again.',
          },
        };
      }
      return output;
    } catch (error) {
      return {
        authenticity: {
          isValid: false,
          problems: `An error occurred during AI analysis. ${error instanceof Error ? error.message : 'Please try again.'}`,
        },
      };
    }
  }
);

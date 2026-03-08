'use server';
/**
 * @fileOverview An AI agent that analyzes safety concerns and suggests proactive/corrective actions.
 *
 * - aiSafetyRecommendationGenerator - A function that handles the safety recommendation generation process.
 * - AISafetyRecommendationGeneratorInput - The input type for the aiSafetyRecommendationGenerator function.
 * - AISafetyRecommendationGeneratorOutput - The return type for the aiSafetyRecommendationGenerator function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AISafetyRecommendationGeneratorInputSchema = z.object({
  safetyConcern: z
    .string()
    .describe('The reported safety concern that needs analysis.'),
});
export type AISafetyRecommendationGeneratorInput = z.infer<
  typeof AISafetyRecommendationGeneratorInputSchema
>;

const AISafetyRecommendationGeneratorOutputSchema = z.object({
  recommendations: z
    .array(z.string())
    .describe('A list of recommended proactive or corrective actions.'),
});
export type AISafetyRecommendationGeneratorOutput = z.infer<
  typeof AISafetyRecommendationGeneratorOutputSchema
>;

export async function aiSafetyRecommendationGenerator(
  input: AISafetyRecommendationGeneratorInput
): Promise<AISafetyRecommendationGeneratorOutput> {
  return aiSafetyRecommendationGeneratorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiSafetyRecommendationGeneratorPrompt',
  input: {schema: AISafetyRecommendationGeneratorInputSchema},
  output: {schema: AISafetyRecommendationGeneratorOutputSchema},
  prompt: `You are an experienced safety officer and expert in workplace safety management. Your task is to analyze reported safety concerns and provide clear, actionable recommendations for proactive and corrective measures.

Based on the following safety concern, provide a list of recommended actions. Ensure the recommendations are practical and aim to improve safety performance.

Safety Concern: {{{safetyConcern}}}`,
});

const aiSafetyRecommendationGeneratorFlow = ai.defineFlow(
  {
    name: 'aiSafetyRecommendationGeneratorFlow',
    inputSchema: AISafetyRecommendationGeneratorInputSchema,
    outputSchema: AISafetyRecommendationGeneratorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

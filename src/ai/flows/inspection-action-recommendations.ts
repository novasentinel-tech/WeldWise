'use server';
/**
 * @fileOverview Generates action recommendations based on inspection data.
 *
 * - inspectionActionRecommendations - A function that generates action recommendations for weld inspections.
 * - InspectionActionRecommendationsInput - The input type for the inspectionActionRecommendations function.
 * - InspectionActionRecommendationsOutput - The return type for the inspectionActionRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InspectionActionRecommendationsInputSchema = z.object({
  inspectionData: z.string().describe('The inspection data to analyze.'),
});
export type InspectionActionRecommendationsInput = z.infer<typeof InspectionActionRecommendationsInputSchema>;

const InspectionActionRecommendationsOutputSchema = z.object({
  summary: z.string().describe('A summary of the inspection data analysis.'),
  recommendations: z.string().describe('Recommended next steps based on the analysis.'),
  suggestedExperts: z.string().describe('Suggested experts to consult, if needed.'),
});
export type InspectionActionRecommendationsOutput = z.infer<typeof InspectionActionRecommendationsOutputSchema>;

export async function inspectionActionRecommendations(input: InspectionActionRecommendationsInput): Promise<InspectionActionRecommendationsOutput> {
  return inspectionActionRecommendationsFlow(input);
}

const inspectionActionRecommendationsPrompt = ai.definePrompt({
  name: 'inspectionActionRecommendationsPrompt',
  input: {schema: InspectionActionRecommendationsInputSchema},
  output: {schema: InspectionActionRecommendationsOutputSchema},
  prompt: `Analyze the following inspection data and generate a summary that highlights any trends, patterns, or potential issues with weld quality or process adherence.\n\nInspection Data: {{{inspectionData}}}\n\nBased on the analysis, recommend potential next steps and suggest relevant experts if needed.\n\nSummary: {{summary}}\nRecommendations: {{recommendations}}\nSuggested Experts: {{suggestedExperts}}`,
});

const inspectionActionRecommendationsFlow = ai.defineFlow(
  {
    name: 'inspectionActionRecommendationsFlow',
    inputSchema: InspectionActionRecommendationsInputSchema,
    outputSchema: InspectionActionRecommendationsOutputSchema,
  },
  async input => {
    const {output} = await inspectionActionRecommendationsPrompt(input);
    return output!;
  }
);

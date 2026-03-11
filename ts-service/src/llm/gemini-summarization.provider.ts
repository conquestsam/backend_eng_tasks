import { Injectable, Logger } from '@nestjs/common';

import {
    CandidateSummaryInput,
    CandidateSummaryResult,
    SummarizationProvider,
} from './summarization-provider.interface';

@Injectable()
export class GeminiSummarizationProvider implements SummarizationProvider {
    private readonly logger = new Logger(GeminiSummarizationProvider.name);
    private readonly apiKey: string;

    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY ?? '';
    }

    async generateCandidateSummary(
        input: CandidateSummaryInput,
    ): Promise<CandidateSummaryResult> {
        const documentsText = input.documents
            .map((doc, i) => `--- Document ${i + 1} ---\n${doc}`)
            .join('\n\n');

        const prompt = `You are a talent assessment AI. Analyze the following candidate documents and provide a structured evaluation.

Candidate ID: ${input.candidateId}

${documentsText}

Respond with a JSON object containing these exact fields:
- "score": a number from 0 to 100 representing overall candidate quality
- "strengths": an array of strings listing candidate strengths (2-5 items)
- "concerns": an array of strings listing concerns or areas for improvement (1-3 items)
- "summary": a 2-3 sentence overall assessment
- "recommendedDecision": one of "advance", "hold", or "reject"

Respond ONLY with the JSON object, no other text.`;

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: {
                            temperature: 0.3,
                            maxOutputTokens: 1024,
                        },
                    }),
                },
            );

            if (!response.ok) {
                const errorBody = await response.text();
                throw new Error(`Gemini API error (${response.status}): ${errorBody}`);
            }

            const data = await response.json();
            const text: string =
                data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

            // Extract JSON from the response (strips markdown code fences if present)
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Failed to extract JSON from Gemini response');
            }

            const parsed = JSON.parse(jsonMatch[0]) as CandidateSummaryResult;

            // Validate and clamp score
            const score = Math.max(0, Math.min(100, Math.round(parsed.score ?? 50)));

            const validDecisions = ['advance', 'hold', 'reject'] as const;
            const decision = validDecisions.includes(
                parsed.recommendedDecision as (typeof validDecisions)[number],
            )
                ? parsed.recommendedDecision
                : 'hold';

            return {
                score,
                strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
                concerns: Array.isArray(parsed.concerns) ? parsed.concerns : [],
                summary: parsed.summary || 'Summary not available.',
                recommendedDecision: decision,
            };
        } catch (error) {
            this.logger.error(`Gemini summarization failed: ${error}`);
            throw error;
        }
    }
}

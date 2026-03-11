import {
    Inject,
    Injectable,
    Logger,
    NotFoundException,
    OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuthUser } from '../auth/auth.types';
import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import {
    SUMMARIZATION_PROVIDER,
    SummarizationProvider,
} from '../llm/summarization-provider.interface';
import { QueueService } from '../queue/queue.service';

interface SummarizeJobPayload {
    summaryId: string;
    candidateId: string;
    workspaceId: string;
}

const QUEUE_NAME = 'summaries';

@Injectable()
export class SummariesService implements OnModuleInit {
    private readonly logger = new Logger(SummariesService.name);

    constructor(
        @InjectRepository(CandidateSummary)
        private readonly summaryRepository: Repository<CandidateSummary>,
        @InjectRepository(CandidateDocument)
        private readonly documentRepository: Repository<CandidateDocument>,
        @Inject(SUMMARIZATION_PROVIDER)
        private readonly summarizationProvider: SummarizationProvider,
        private readonly queueService: QueueService,
    ) { }

    onModuleInit(): void {
        this.queueService.registerWorker<SummarizeJobPayload>(
            QUEUE_NAME,
            async (job) => {
                await this.processJob(job.data);
            },
        );
    }

    async generateSummary(
        candidateId: string,
        user: AuthUser,
    ): Promise<CandidateSummary> {
        const summary = this.summaryRepository.create({
            candidateId,
            workspaceId: user.workspaceId,
            status: 'pending',
        });

        const saved = await this.summaryRepository.save(summary);

        await this.queueService.enqueue<SummarizeJobPayload>(
            'summarize-candidate',
            {
                summaryId: saved.id,
                candidateId,
                workspaceId: user.workspaceId,
            },
            QUEUE_NAME,
        );

        return saved;
    }

    async listSummaries(
        candidateId: string,
        user: AuthUser,
        skip = 0,
        limit = 20,
    ): Promise<CandidateSummary[]> {
        return this.summaryRepository.find({
            where: { candidateId, workspaceId: user.workspaceId },
            order: { createdAt: 'DESC' },
            skip,
            take: limit,
        });
    }

    async getSummary(
        candidateId: string,
        summaryId: string,
        user: AuthUser,
    ): Promise<CandidateSummary> {
        const summary = await this.summaryRepository.findOne({
            where: { id: summaryId, candidateId, workspaceId: user.workspaceId },
        });

        if (!summary) {
            throw new NotFoundException(
                `Summary ${summaryId} not found for candidate ${candidateId}`,
            );
        }

        return summary;
    }

    private async processJob(payload: SummarizeJobPayload): Promise<void> {
        const { summaryId, candidateId, workspaceId } = payload;

        const summary = await this.summaryRepository.findOne({
            where: { id: summaryId },
        });

        if (!summary) {
            this.logger.error(`Summary ${summaryId} not found, skipping`);
            return;
        }

        // Mark as processing
        summary.status = 'processing';
        await this.summaryRepository.save(summary);

        try {
            // Get all documents for the candidate
            const documents = await this.documentRepository.find({
                where: { candidateId, workspaceId },
                order: { uploadedAt: 'ASC' },
            });

            const documentTexts = documents.map(
                (d) => `[${d.documentType}: ${d.fileName}]\n${d.rawText}`,
            );

            // Call LLM
            const result = await this.summarizationProvider.generateCandidateSummary({
                candidateId,
                documents: documentTexts,
            });

            // Update summary with results
            summary.status = 'completed';
            summary.score = result.score;
            summary.strengths = result.strengths;
            summary.concerns = result.concerns;
            summary.summary = result.summary;
            summary.recommendedDecision = result.recommendedDecision;
            summary.provider = process.env.GEMINI_API_KEY ? 'gemini' : 'fake';
            summary.promptVersion = 'v1';
            summary.completedAt = new Date();

            await this.summaryRepository.save(summary);
            this.logger.log(`Summary ${summaryId} completed successfully`);
        } catch (error) {
            summary.status = 'failed';
            summary.errorMessage =
                error instanceof Error ? error.message : String(error);
            await this.summaryRepository.save(summary);
            this.logger.error(`Summary ${summaryId} failed: ${summary.errorMessage}`);
        }
    }
}

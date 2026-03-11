import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { SUMMARIZATION_PROVIDER } from '../llm/summarization-provider.interface';
import { QueueService } from '../queue/queue.service';
import { SummariesService } from './summaries.service';

describe('SummariesService', () => {
    let service: SummariesService;

    const summaryRepository = {
        create: jest.fn(),
        save: jest.fn(),
        find: jest.fn(),
        findOne: jest.fn(),
    };

    const documentRepository = {
        find: jest.fn(),
    };

    const mockSummarizationProvider = {
        generateCandidateSummary: jest.fn(),
    };

    const mockQueueService = {
        enqueue: jest.fn().mockResolvedValue({
            id: 'job-1',
            name: 'summarize-candidate',
            payload: {},
            enqueuedAt: new Date().toISOString(),
        }),
        registerWorker: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SummariesService,
                {
                    provide: getRepositoryToken(CandidateSummary),
                    useValue: summaryRepository,
                },
                {
                    provide: getRepositoryToken(CandidateDocument),
                    useValue: documentRepository,
                },
                {
                    provide: SUMMARIZATION_PROVIDER,
                    useValue: mockSummarizationProvider,
                },
                {
                    provide: QueueService,
                    useValue: mockQueueService,
                },
            ],
        }).compile();

        service = module.get<SummariesService>(SummariesService);
    });

    it('creates a pending summary and enqueues a job', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        const candidateId = '550e8400-e29b-41d4-a716-446655440000';

        summaryRepository.create.mockImplementation((value: unknown) => ({
            id: 'sum-1',
            ...value as object,
        }));
        summaryRepository.save.mockImplementation(async (value: unknown) => value);

        const result = await service.generateSummary(candidateId, user);

        expect(summaryRepository.create).toHaveBeenCalledWith({
            candidateId,
            workspaceId: 'workspace-1',
            status: 'pending',
        });
        expect(summaryRepository.save).toHaveBeenCalled();
        expect(mockQueueService.enqueue).toHaveBeenCalledWith(
            'summarize-candidate',
            expect.objectContaining({
                summaryId: 'sum-1',
                candidateId,
                workspaceId: 'workspace-1',
            }),
            'summaries',
        );
        expect(result.status).toBe('pending');
    });

    it('lists summaries for a candidate', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        summaryRepository.find.mockResolvedValue([
            { id: 'sum-1', candidateId: 'c-1', status: 'completed' },
        ]);

        const results = await service.listSummaries('c-1', user);

        expect(results).toHaveLength(1);
        expect(summaryRepository.find).toHaveBeenCalledWith({
            where: { candidateId: 'c-1', workspaceId: 'workspace-1' },
            order: { createdAt: 'DESC' },
            skip: 0,
            take: 20,
        });
    });

    it('throws NotFoundException when summary not found', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        summaryRepository.findOne.mockResolvedValue(null);

        await expect(
            service.getSummary('c-1', 'sum-999', user),
        ).rejects.toThrow('Summary sum-999 not found');
    });
});

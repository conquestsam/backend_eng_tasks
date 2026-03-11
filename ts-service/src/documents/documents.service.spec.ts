import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CandidateDocument } from '../entities/candidate-document.entity';
import { DocumentsService } from './documents.service';

describe('DocumentsService', () => {
    let service: DocumentsService;

    const documentRepository = {
        create: jest.fn(),
        save: jest.fn(),
        find: jest.fn(),
        findOne: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DocumentsService,
                {
                    provide: getRepositoryToken(CandidateDocument),
                    useValue: documentRepository,
                },
            ],
        }).compile();

        service = module.get<DocumentsService>(DocumentsService);
    });

    it('uploads a document for a candidate', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        const dto = {
            candidateId: '550e8400-e29b-41d4-a716-446655440000',
            documentType: 'resume' as const,
            fileName: 'resume.pdf',
            rawText: 'Senior engineer with 10 years of experience.',
        };

        documentRepository.create.mockImplementation((value: unknown) => value);
        documentRepository.save.mockImplementation(async (value: unknown) => ({
            id: 'doc-1',
            ...value as object,
        }));

        const result = await service.uploadDocument(
            '550e8400-e29b-41d4-a716-446655440000',
            user,
            dto,
        );

        expect(documentRepository.create).toHaveBeenCalled();
        expect(documentRepository.save).toHaveBeenCalled();
        expect(result.candidateId).toBe('550e8400-e29b-41d4-a716-446655440000');
        expect(result.workspaceId).toBe('workspace-1');
    });

    it('lists documents for a candidate', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        documentRepository.find.mockResolvedValue([
            { id: 'doc-1', candidateId: 'c-1', fileName: 'resume.pdf' },
        ]);

        const result = await service.listDocuments('c-1', user);

        expect(result).toHaveLength(1);
        expect(documentRepository.find).toHaveBeenCalledWith({
            where: { candidateId: 'c-1', workspaceId: 'workspace-1' },
            order: { uploadedAt: 'DESC' },
        });
    });

    it('throws NotFoundException when document not found', async () => {
        const user = { userId: 'user-1', workspaceId: 'workspace-1' };
        documentRepository.findOne.mockResolvedValue(null);

        await expect(
            service.getDocument('c-1', 'doc-999', user),
        ).rejects.toThrow('Document doc-999 not found');
    });
});

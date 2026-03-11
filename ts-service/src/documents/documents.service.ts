import { randomUUID } from 'crypto';

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuthUser } from '../auth/auth.types';
import { CandidateDocument } from '../entities/candidate-document.entity';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Injectable()
export class DocumentsService {
    constructor(
        @InjectRepository(CandidateDocument)
        private readonly documentRepository: Repository<CandidateDocument>,
    ) { }

    async uploadDocument(
        candidateId: string,
        user: AuthUser,
        dto: UploadDocumentDto,
    ): Promise<CandidateDocument> {
        const document = this.documentRepository.create({
            candidateId,
            workspaceId: user.workspaceId,
            documentType: dto.documentType ?? 'resume',
            fileName: dto.fileName,
            storageKey: `${user.workspaceId}/${candidateId}/${randomUUID()}`,
            rawText: dto.rawText,
        });

        return this.documentRepository.save(document);
    }

    async listDocuments(
        candidateId: string,
        user: AuthUser,
    ): Promise<CandidateDocument[]> {
        return this.documentRepository.find({
            where: { candidateId, workspaceId: user.workspaceId },
            order: { uploadedAt: 'DESC' },
        });
    }

    async getDocument(
        candidateId: string,
        documentId: string,
        user: AuthUser,
    ): Promise<CandidateDocument> {
        const doc = await this.documentRepository.findOne({
            where: { id: documentId, candidateId, workspaceId: user.workspaceId },
        });

        if (!doc) {
            throw new NotFoundException(
                `Document ${documentId} not found for candidate ${candidateId}`,
            );
        }

        return doc;
    }
}

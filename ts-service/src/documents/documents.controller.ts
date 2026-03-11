import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/auth-user.decorator';
import { AuthUser } from '../auth/auth.types';
import { FakeAuthGuard } from '../auth/fake-auth.guard';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { DocumentsService } from './documents.service';

@Controller('candidates/:candidateId/documents')
@UseGuards(FakeAuthGuard)
export class DocumentsController {
    constructor(private readonly documentsService: DocumentsService) { }

    @Post()
    async uploadDocument(
        @Param('candidateId') candidateId: string,
        @CurrentUser() user: AuthUser,
        @Body() dto: UploadDocumentDto,
    ) {
        return this.documentsService.uploadDocument(candidateId, user, dto);
    }

    @Get()
    async listDocuments(
        @Param('candidateId') candidateId: string,
        @CurrentUser() user: AuthUser,
    ) {
        return this.documentsService.listDocuments(candidateId, user);
    }

    @Get(':documentId')
    async getDocument(
        @Param('candidateId') candidateId: string,
        @Param('documentId') documentId: string,
        @CurrentUser() user: AuthUser,
    ) {
        return this.documentsService.getDocument(candidateId, documentId, user);
    }
}

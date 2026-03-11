import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { DocumentType } from '../../entities/candidate-document.entity';

export class UploadDocumentDto {
    @IsUUID()
    @IsNotEmpty()
    candidateId!: string;

    @IsEnum(['resume', 'cover_letter', 'reference', 'other'])
    @IsOptional()
    documentType?: DocumentType = 'resume';

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    fileName!: string;

    @IsString()
    @IsNotEmpty()
    rawText!: string;
}

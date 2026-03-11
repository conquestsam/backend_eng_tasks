import { IsOptional, IsUUID } from 'class-validator';

export class GenerateSummaryDto {
    @IsOptional()
    @IsUUID()
    candidateId?: string;
}

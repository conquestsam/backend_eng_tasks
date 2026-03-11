import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { LlmModule } from '../llm/llm.module';
import { QueueModule } from '../queue/queue.module';
import { SummariesController } from './summaries.controller';
import { SummariesService } from './summaries.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([CandidateSummary, CandidateDocument]),
        LlmModule,
        QueueModule,
    ],
    controllers: [SummariesController],
    providers: [SummariesService],
    exports: [SummariesService],
})
export class SummariesModule { }

import {
    Controller,
    DefaultValuePipe,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/auth-user.decorator';
import { AuthUser } from '../auth/auth.types';
import { FakeAuthGuard } from '../auth/fake-auth.guard';
import { SummariesService } from './summaries.service';

@Controller('candidates/:candidateId/summaries')
@UseGuards(FakeAuthGuard)
export class SummariesController {
    constructor(private readonly summariesService: SummariesService) { }

    @Post('generate')
    @HttpCode(HttpStatus.ACCEPTED)
    async generateSummary(
        @Param('candidateId') candidateId: string,
        @CurrentUser() user: AuthUser,
    ) {
        return this.summariesService.generateSummary(candidateId, user);
    }

    @Get()
    async listSummaries(
        @Param('candidateId') candidateId: string,
        @CurrentUser() user: AuthUser,
        @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
        @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    ) {
        return this.summariesService.listSummaries(candidateId, user, skip, limit);
    }

    @Get(':summaryId')
    async getSummary(
        @Param('candidateId') candidateId: string,
        @Param('summaryId') summaryId: string,
        @CurrentUser() user: AuthUser,
    ) {
        return this.summariesService.getSummary(candidateId, summaryId, user);
    }
}

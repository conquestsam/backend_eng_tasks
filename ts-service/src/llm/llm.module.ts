import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { FakeSummarizationProvider } from './fake-summarization.provider';
import { GeminiSummarizationProvider } from './gemini-summarization.provider';
import { SUMMARIZATION_PROVIDER } from './summarization-provider.interface';

@Module({
    providers: [
        {
            provide: SUMMARIZATION_PROVIDER,
            useFactory: (configService: ConfigService) => {
                const apiKey = configService.get<string>('GEMINI_API_KEY');
                if (apiKey) {
                    return new GeminiSummarizationProvider();
                }
                return new FakeSummarizationProvider();
            },
            inject: [ConfigService],
        },
    ],
    exports: [SUMMARIZATION_PROVIDER],
})
export class LlmModule { }

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from './auth/auth.module';
import { defaultDatabaseUrl, getTypeOrmOptions } from './config/typeorm.options';
import { DocumentsModule } from './documents/documents.module';
import { HealthModule } from './health/health.module';
import { LlmModule } from './llm/llm.module';
import { QueueModule } from './queue/queue.module';
import { SampleModule } from './sample/sample.module';
import { SummariesModule } from './summaries/summaries.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                const databaseUrl =
                    configService.get<string>('DATABASE_URL') ?? defaultDatabaseUrl;
                return getTypeOrmOptions(databaseUrl);
            },
        }),
        AuthModule,
        HealthModule,
        SampleModule,
        DocumentsModule,
        SummariesModule,
        LlmModule,
        QueueModule,
    ],
})
export class AppModule { }

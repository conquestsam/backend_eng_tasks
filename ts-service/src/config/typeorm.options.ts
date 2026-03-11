import { DataSourceOptions } from 'typeorm';

import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { SampleCandidate } from '../entities/sample-candidate.entity';
import { SampleWorkspace } from '../entities/sample-workspace.entity';
import { CreateCandidateEntities1710000000001 } from '../migrations/1710000000001-CreateCandidateEntities';
import { InitialStarterEntities1710000000000 } from '../migrations/1710000000000-InitialStarterEntities';

export const defaultDatabaseUrl =
    'postgres://assessment_user:assessment_pass@localhost:5433/assessment_db';

export function getTypeOrmOptions(
    databaseUrl: string,
): DataSourceOptions {
    return {
        type: 'postgres',
        url: databaseUrl,
        entities: [SampleWorkspace, SampleCandidate, CandidateDocument, CandidateSummary],
        migrations: [InitialStarterEntities1710000000000, CreateCandidateEntities1710000000001],
        synchronize: false,
        logging: process.env.NODE_ENV === 'development',
    };
}

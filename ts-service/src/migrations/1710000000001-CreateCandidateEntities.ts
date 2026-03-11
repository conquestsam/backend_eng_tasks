import {
    MigrationInterface,
    QueryRunner,
    Table,
    TableIndex,
} from 'typeorm';

export class CreateCandidateEntities1710000000001 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // --- Create document type enum ---
        await queryRunner.query(
            `CREATE TYPE "document_type_enum" AS ENUM ('resume', 'cover_letter', 'reference', 'other')`,
        );

        // --- Create summary status enum ---
        await queryRunner.query(
            `CREATE TYPE "summary_status_enum" AS ENUM ('pending', 'processing', 'completed', 'failed')`,
        );

        // --- Create recommended decision enum ---
        await queryRunner.query(
            `CREATE TYPE "recommended_decision_enum" AS ENUM ('advance', 'hold', 'reject')`,
        );

        // --- candidate_documents table ---
        await queryRunner.createTable(
            new Table({
                name: 'candidate_documents',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'candidate_id',
                        type: 'uuid',
                        isNullable: false,
                    },
                    {
                        name: 'document_type',
                        type: 'document_type_enum',
                        default: `'resume'`,
                        isNullable: false,
                    },
                    {
                        name: 'file_name',
                        type: 'varchar',
                        length: '255',
                        isNullable: false,
                    },
                    {
                        name: 'storage_key',
                        type: 'varchar',
                        isNullable: false,
                        isUnique: true,
                    },
                    {
                        name: 'raw_text',
                        type: 'text',
                        isNullable: false,
                    },
                    {
                        name: 'uploaded_at',
                        type: 'timestamptz',
                        default: 'now()',
                        isNullable: false,
                    },
                    {
                        name: 'workspace_id',
                        type: 'varchar',
                        length: '64',
                        isNullable: false,
                    },
                ],
            }),
        );

        await queryRunner.createIndex(
            'candidate_documents',
            new TableIndex({
                name: 'idx_candidate_documents_candidate_id',
                columnNames: ['candidate_id'],
            }),
        );
        await queryRunner.createIndex(
            'candidate_documents',
            new TableIndex({
                name: 'idx_candidate_documents_workspace_id',
                columnNames: ['workspace_id'],
            }),
        );

        // --- candidate_summaries table ---
        await queryRunner.createTable(
            new Table({
                name: 'candidate_summaries',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'candidate_id',
                        type: 'uuid',
                        isNullable: false,
                    },
                    {
                        name: 'status',
                        type: 'summary_status_enum',
                        default: `'pending'`,
                        isNullable: false,
                    },
                    {
                        name: 'score',
                        type: 'int',
                        isNullable: true,
                    },
                    {
                        name: 'strengths',
                        type: 'jsonb',
                        isNullable: true,
                        default: `'[]'`,
                    },
                    {
                        name: 'concerns',
                        type: 'jsonb',
                        isNullable: true,
                        default: `'[]'`,
                    },
                    {
                        name: 'summary',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'recommended_decision',
                        type: 'recommended_decision_enum',
                        isNullable: true,
                    },
                    {
                        name: 'provider',
                        type: 'varchar',
                        length: '50',
                        isNullable: true,
                    },
                    {
                        name: 'prompt_version',
                        type: 'varchar',
                        length: '50',
                        isNullable: true,
                    },
                    {
                        name: 'error_message',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'created_at',
                        type: 'timestamptz',
                        default: 'now()',
                        isNullable: false,
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamptz',
                        default: 'now()',
                        isNullable: false,
                    },
                    {
                        name: 'completed_at',
                        type: 'timestamptz',
                        isNullable: true,
                    },
                    {
                        name: 'workspace_id',
                        type: 'varchar',
                        length: '64',
                        isNullable: false,
                    },
                ],
            }),
        );

        // Indexes
        await queryRunner.createIndex(
            'candidate_summaries',
            new TableIndex({
                name: 'idx_candidate_summaries_candidate_id',
                columnNames: ['candidate_id'],
            }),
        );
        await queryRunner.createIndex(
            'candidate_summaries',
            new TableIndex({
                name: 'idx_candidate_summaries_workspace_id',
                columnNames: ['workspace_id'],
            }),
        );
        await queryRunner.createIndex(
            'candidate_summaries',
            new TableIndex({
                name: 'idx_candidate_summaries_status',
                columnNames: ['status'],
            }),
        );

        // Check constraint for score range
        await queryRunner.query(
            `ALTER TABLE "candidate_summaries" ADD CONSTRAINT "chk_candidate_summaries_score" CHECK (score IS NULL OR (score >= 0 AND score <= 100))`,
        );

        // Ensure uuid-ossp extension exists
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('candidate_summaries', true);
        await queryRunner.dropTable('candidate_documents', true);
        await queryRunner.query(`DROP TYPE IF EXISTS "recommended_decision_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "summary_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "document_type_enum"`);
    }
}

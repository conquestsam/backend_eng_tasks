import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';

import { RecommendedDecision } from '../llm/summarization-provider.interface';

export type SummaryStatus = 'pending' | 'processing' | 'completed' | 'failed';

@Entity({ name: 'candidate_summaries' })
export class CandidateSummary {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_candidate_summaries_candidate_id')
    @Column({ name: 'candidate_id', type: 'uuid' })
    candidateId!: string;

    @Index('idx_candidate_summaries_status')
    @Column({
        type: 'enum',
        enum: ['pending', 'processing', 'completed', 'failed'],
        enumName: 'summary_status_enum',
        default: 'pending',
    })
    status!: SummaryStatus;

    @Column({ type: 'int', nullable: true })
    score!: number | null;

    @Column({ type: 'jsonb', nullable: true, default: '[]' })
    strengths!: string[];

    @Column({ type: 'jsonb', nullable: true, default: '[]' })
    concerns!: string[];

    @Column({ type: 'text', nullable: true })
    summary!: string | null;

    @Column({
        name: 'recommended_decision',
        type: 'enum',
        enum: ['advance', 'hold', 'reject'],
        enumName: 'recommended_decision_enum',
        nullable: true,
    })
    recommendedDecision!: RecommendedDecision | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    provider!: string | null;

    @Column({ name: 'prompt_version', type: 'varchar', length: 50, nullable: true })
    promptVersion!: string | null;

    @Column({ name: 'error_message', type: 'text', nullable: true })
    errorMessage!: string | null;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt!: Date;

    @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
    completedAt!: Date | null;

    @Index('idx_candidate_summaries_workspace_id')
    @Column({ name: 'workspace_id', type: 'varchar', length: 64 })
    workspaceId!: string;
}

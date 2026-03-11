import {
    Column,
    Entity,
    Index,
    PrimaryGeneratedColumn,
} from 'typeorm';

export type DocumentType = 'resume' | 'cover_letter' | 'reference' | 'other';

@Entity({ name: 'candidate_documents' })
export class CandidateDocument {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_candidate_documents_candidate_id')
    @Column({ name: 'candidate_id', type: 'uuid' })
    candidateId!: string;

    @Column({
        name: 'document_type',
        type: 'enum',
        enum: ['resume', 'cover_letter', 'reference', 'other'],
        enumName: 'document_type_enum',
        default: 'resume',
    })
    documentType!: DocumentType;

    @Column({ name: 'file_name', type: 'varchar', length: 255 })
    fileName!: string;

    @Column({ name: 'storage_key', type: 'varchar', unique: true })
    storageKey!: string;

    @Column({ name: 'raw_text', type: 'text' })
    rawText!: string;

    @Column({ name: 'uploaded_at', type: 'timestamptz', default: () => 'now()' })
    uploadedAt!: Date;

    @Index('idx_candidate_documents_workspace_id')
    @Column({ name: 'workspace_id', type: 'varchar', length: 64 })
    workspaceId!: string;
}

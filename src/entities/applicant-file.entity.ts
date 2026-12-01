 import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
} from 'typeorm';

@Entity('applicant_files')
export class ApplicantFile {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    applicant_id: number;

    @Column()
    file_name: string;

    @Column()
    file_path: string;

    @Column({ nullable: true })
    file_url: string;

    @Column({ nullable: true })
    mime_type: string;

    @Column({ type: 'bigint', nullable: true })
    file_size: number;

    @CreateDateColumn()
    created_at: Date;
}
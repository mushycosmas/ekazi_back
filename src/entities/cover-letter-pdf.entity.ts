
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

@Entity('cover_letter_pdfs')
export class CoverLetterPdf {

    @PrimaryGeneratedColumn({
        type: 'bigint',
        unsigned: true,
    })
    id: number;

    @Index()
    @Column({
        type: 'bigint',
        unsigned: true,
    })
    applicant_id: number;

    @Column({
        type: 'varchar',
        length: 100,
    })
    template: string;

    @Column({
        type: 'varchar',
        length: 255,
    })
    file_name: string;

    @Column({
        type: 'text',
    })
    file_path: string;

    @Column({
        type: 'text',
    })
    file_url: string;

    @Column({
        type: 'varchar',
        length: 100,
        default: 'application/pdf',
    })
    mime_type: string;

    @Column({
        type: 'bigint',
        unsigned: true,
        default: 0,
    })
    file_size: number;

    @CreateDateColumn({
        type: 'timestamp',
        nullable: true,
    })
    created_at: Date;

    @UpdateDateColumn({
        type: 'timestamp',
        nullable: true,
    })
    updated_at: Date;
}

 import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('cv_pdfs')
export class CvPdf {

    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        type: 'int',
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
        type: 'varchar',
        length: 500,
    })
    file_path: string;

    @Column({
        type: 'varchar',
        length: 500,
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
        nullable: true,
    })
    file_size: number | null;

    @CreateDateColumn()
    created_at: Date;
}
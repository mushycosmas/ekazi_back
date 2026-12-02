
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('freelencer_visible_statuses')
export class FreelencerVisibleStatus {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true,
  })
  id: number;

  @Index()
  @Column({
    type: 'int',
    unsigned: true,
  })
  visiable_status_id: number;

  @Index()
  @Column({
    type: 'int',
    unsigned: true,
  })
  freelencer_id: number;

  @Column({
    type: 'tinyint',
    width: 1,
  })
  status: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  created_at: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updated_at: Date;
}
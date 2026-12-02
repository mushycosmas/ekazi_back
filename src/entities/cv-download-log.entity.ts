 import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('cv_download_logs')
export class CvDownloadLog {
  @PrimaryGeneratedColumn()
  id: number;

  /**
   * CV Template
   */
  @Index()
  @Column({ type: 'int' })
  template_id: number;

  @Column({
    type: 'varchar',
    length: 300,
  })
  template_name: string;

  /**
   * Location
   */
  @Column({
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  city: string | null;

  @Column({
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  country: string | null;

  /**
   * IP Address
   *
   * IPv4 = max 15 characters
   * IPv6 = up to 45 characters
   */
  @Index()
  @Column({
    type: 'varchar',
    length: 45,
    nullable: true,
  })
  ip_address: string | null;

  /**
   * Complete raw User-Agent
   */
  @Column({
    type: 'text',
    nullable: true,
  })
  user_agent: string | null;

  /**
   * Device information
   *
   * Examples:
   * desktop
   * mobile
   * tablet
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  device: string | null;

  /**
   * Device manufacturer
   *
   * Examples:
   * Samsung
   * Apple
   * Xiaomi
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  device_vendor: string | null;

  /**
   * Device model
   *
   * Examples:
   * SM-A546E
   * iPhone
   * Redmi Note 12
   */
  @Column({
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  device_model: string | null;

  /**
   * Operating System
   *
   * Examples:
   * Windows
   * Android
   * iOS
   * macOS
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  os: string | null;

  /**
   * OS Version
   *
   * Examples:
   * 11
   * 14
   * 18.1
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  os_version: string | null;

  /**
   * Browser
   *
   * Examples:
   * Chrome
   * Firefox
   * Edge
   * Safari
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  browser: string | null;

  /**
   * Browser version
   */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  browser_version: string | null;

  /**
   * Hour of download
   *
   * 0 - 23
   */
  @Column({
    type: 'tinyint',
    unsigned: true,
    nullable: true,
  })
  hour: number | null;

  /**
   * Day of week
   *
   * Sunday    = 0
   * Monday    = 1
   * Tuesday   = 2
   * Wednesday = 3
   * Thursday  = 4
   * Friday    = 5
   * Saturday  = 6
   */
  @Column({
    type: 'tinyint',
    unsigned: true,
    nullable: true,
  })
  day: number | null;

  /**
   * Timestamps
   */
  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updated_at: Date;
}
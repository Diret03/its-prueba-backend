import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Tabla `users` (única tabla modelada, según la nota del PDF).
 * Incluye constraint de email único, índice y audit fields.
 */
@Entity('users')
export class UserOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  firstName: string;

  @Column({ type: 'varchar', length: 80 })
  lastName: string;

  @Index('IDX_users_email', { unique: true })
  @Column({ type: 'varchar', length: 160, unique: true })
  email: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // --- Audit fields ---
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/**
 * Modelo de lectura (READ DB). Proyección denormalizada construida por
 * el proyector a partir de los Domain Events. Optimizada para consultas;
 * sin lógica de negocio ni constraints transaccionales.
 */
@Entity('user_projections')
export class UserProjectionOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  firstName: string;

  @Column({ type: 'varchar', length: 80 })
  lastName: string;

  @Index('IDX_user_projections_email')
  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz' })
  updatedAt: Date;

  /** Versión del agregado proyectada (trazabilidad write→read). */
  @Column({ type: 'int', default: 1 })
  version: number;
}

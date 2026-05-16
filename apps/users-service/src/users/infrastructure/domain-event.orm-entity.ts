import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * Event store (WRITE DB). Append-only: cada fila es un Domain Event
 * inmutable y es la **fuente de verdad** del agregado.
 *
 * UNIQUE (aggregateId, version) → concurrencia optimista: dos escrituras
 * concurrentes sobre el mismo agregado no pueden generar la misma versión.
 */
@Entity('domain_events')
@Unique('UQ_domain_events_aggregate_version', ['aggregateId', 'version'])
export class DomainEventOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_domain_events_aggregate')
  @Column({ type: 'uuid' })
  aggregateId: string;

  @Column({ type: 'varchar', length: 40, default: 'User' })
  aggregateType: string;

  @Column({ type: 'varchar', length: 80 })
  eventType: string;

  @Column({ type: 'jsonb' })
  payload: Record<string, any>;

  @Column({ type: 'int' })
  version: number;

  @CreateDateColumn({ type: 'timestamptz' })
  occurredAt: Date;
}

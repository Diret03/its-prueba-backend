import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { UserView } from '@contracts';
import { UserAggregate } from '../domain/user.aggregate';
import { DomainEventOrmEntity } from './domain-event.orm-entity';
import { UserOrmEntity } from './user.orm-entity';
import { eventType, fromStored, toPayload } from './event-registry';

/**
 * Repositorio Event-Sourced (WRITE DB).
 *
 * - `domain_events` es la fuente de verdad (append-only, versionado).
 * - `users` es un snapshot del estado actual en la MISMA transacción:
 *   garantiza la invariante de email único (UNIQUE) y sirve de índice.
 * - El agregado se reconstruye reproduciendo su stream de eventos.
 */
@Injectable()
export class EventSourcedUserRepository {
  constructor(
    @InjectDataSource('write') private readonly write: DataSource,
  ) {}

  /** Persiste los eventos no confirmados + actualiza el snapshot (1 tx ACID). */
  async save(aggregate: UserAggregate): Promise<void> {
    const events = aggregate.getUncommittedEvents();
    if (events.length === 0) return;

    await this.write.transaction(async (manager) => {
      const eventsRepo = manager.getRepository(DomainEventOrmEntity);
      const snapshotRepo = manager.getRepository(UserOrmEntity);

      const last = await eventsRepo
        .createQueryBuilder('e')
        .select('MAX(e.version)', 'max')
        .where('e.aggregateId = :id', { id: aggregate.id })
        .getRawOne<{ max: string | null }>();

      let version = last?.max ? parseInt(last.max, 10) : 0;

      for (const event of events) {
        version += 1;
        await eventsRepo.insert({
          aggregateId: aggregate.id,
          aggregateType: 'User',
          eventType: eventType(event),
          payload: toPayload(event),
          version,
        });
      }

      // Snapshot de estado actual en la misma transacción.
      if (aggregate.isDeleted) {
        await snapshotRepo.delete({ id: aggregate.id });
      } else {
        await snapshotRepo.save({
          id: aggregate.id,
          firstName: aggregate.firstName,
          lastName: aggregate.lastName,
          email: aggregate.email,
          isActive: aggregate.isActive,
        });
      }
    });
  }

  /** Reconstruye el agregado reproduciendo su stream de eventos. */
  async getById(id: string): Promise<UserAggregate | null> {
    const rows = await this.write
      .getRepository(DomainEventOrmEntity)
      .find({ where: { aggregateId: id }, order: { version: 'ASC' } });

    if (rows.length === 0) return null;

    const aggregate = UserAggregate.fromHistory(
      rows.map((r) => fromStored(r.eventType, r.payload)),
    );
    return aggregate.isDeleted ? null : aggregate;
  }

  /** Invariante de unicidad: se valida contra el snapshot (consistencia fuerte). */
  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.write
      .getRepository(UserOrmEntity)
      .count({ where: { email } });
    return count > 0;
  }

  /**
   * Estado actual leído del snapshot (WRITE DB) como UserView, con
   * timestamps reales. Se usa para devolver el recurso en las
   * respuestas síncronas de escritura.
   */
  async getSnapshotView(id: string): Promise<UserView | null> {
    const row = await this.write
      .getRepository(UserOrmEntity)
      .findOne({ where: { id } });
    if (!row) return null;
    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  /** Stream completo de eventos (auditoría / verificación). */
  getEventStream(id: string): Promise<DomainEventOrmEntity[]> {
    return this.write
      .getRepository(DomainEventOrmEntity)
      .find({ where: { aggregateId: id }, order: { version: 'ASC' } });
  }
}

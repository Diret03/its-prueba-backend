import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { UserCreatedEvent } from '../../../domain/events/user-created.event';
import { UserUpdatedEvent } from '../../../domain/events/user-updated.event';
import { UserDeletedEvent } from '../../../domain/events/user-deleted.event';
import { UserProjectionRepository } from '../../../infrastructure/user-projection.repository';

/**
 * Proyector: consume los Domain Events publicados tras `aggregate.commit()`
 * y mantiene el modelo de lectura (READ DB). Aquí ocurre la consistencia
 * eventual write→read propia de CQRS físico.
 */
@EventsHandler(UserCreatedEvent)
export class UserCreatedProjection
  implements IEventHandler<UserCreatedEvent>
{
  private readonly logger = new Logger('Projection');
  constructor(private readonly read: UserProjectionRepository) {}

  async handle(event: UserCreatedEvent) {
    const now = new Date();
    await this.read.insert({
      id: event.id,
      firstName: event.firstName,
      lastName: event.lastName,
      email: event.email,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      version: 1,
    });
    this.logger.log(`proyectado UserCreated -> ${event.id}`);
  }
}

@EventsHandler(UserUpdatedEvent)
export class UserUpdatedProjection
  implements IEventHandler<UserUpdatedEvent>
{
  private readonly logger = new Logger('Projection');
  constructor(private readonly read: UserProjectionRepository) {}

  async handle(event: UserUpdatedEvent) {
    await this.read.apply(event.id, event.changes);
    this.logger.log(`proyectado UserUpdated -> ${event.id}`);
  }
}

@EventsHandler(UserDeletedEvent)
export class UserDeletedProjection
  implements IEventHandler<UserDeletedEvent>
{
  private readonly logger = new Logger('Projection');
  constructor(private readonly read: UserProjectionRepository) {}

  async handle(event: UserDeletedEvent) {
    await this.read.remove(event.id);
    this.logger.log(`proyectado UserDeleted -> ${event.id}`);
  }
}

export const UserProjectionHandlers = [
  UserCreatedProjection,
  UserUpdatedProjection,
  UserDeletedProjection,
];

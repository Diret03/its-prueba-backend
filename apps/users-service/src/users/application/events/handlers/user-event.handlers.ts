import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { UserCreatedEvent } from '../../../domain/events/user-created.event';
import { UserUpdatedEvent } from '../../../domain/events/user-updated.event';
import { UserDeletedEvent } from '../../../domain/events/user-deleted.event';

/**
 * Manejadores de Domain Events. Aquí se concentran los efectos
 * secundarios (logging / integración / proyecciones). Mantenerlos
 * separados de los command handlers es parte del patrón CQRS.
 */
@EventsHandler(UserCreatedEvent)
export class UserCreatedHandler implements IEventHandler<UserCreatedEvent> {
  private readonly logger = new Logger('DomainEvent');
  handle(event: UserCreatedEvent) {
    this.logger.log(
      `UserCreated -> ${event.id} (${event.email})`,
    );
  }
}

@EventsHandler(UserUpdatedEvent)
export class UserUpdatedHandler implements IEventHandler<UserUpdatedEvent> {
  private readonly logger = new Logger('DomainEvent');
  handle(event: UserUpdatedEvent) {
    this.logger.log(
      `UserUpdated -> ${event.id} ${JSON.stringify(event.changes)}`,
    );
  }
}

@EventsHandler(UserDeletedEvent)
export class UserDeletedHandler implements IEventHandler<UserDeletedEvent> {
  private readonly logger = new Logger('DomainEvent');
  handle(event: UserDeletedEvent) {
    this.logger.log(`UserDeleted -> ${event.id}`);
  }
}

export const UserEventHandlers = [
  UserCreatedHandler,
  UserUpdatedHandler,
  UserDeletedHandler,
];

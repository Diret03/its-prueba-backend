import { IEvent } from '@nestjs/cqrs';
import { UserCreatedEvent } from '../domain/events/user-created.event';
import { UserUpdatedEvent } from '../domain/events/user-updated.event';
import { UserDeletedEvent } from '../domain/events/user-deleted.event';

/**
 * (De)serialización de Domain Events para el event store.
 *
 * Al reproducir el stream, @nestjs/cqrs enruta por `event.constructor.name`,
 * así que hay que **reinstanciar la clase concreta** (no basta el JSON).
 */
export const eventType = (event: IEvent): string => event.constructor.name;

export const toPayload = (event: IEvent): Record<string, any> => ({
  ...(event as object),
});

export function fromStored(
  type: string,
  payload: Record<string, any>,
): IEvent {
  switch (type) {
    case UserCreatedEvent.name:
      return new UserCreatedEvent(
        payload.id,
        payload.firstName,
        payload.lastName,
        payload.email,
      );
    case UserUpdatedEvent.name:
      return new UserUpdatedEvent(payload.id, payload.changes);
    case UserDeletedEvent.name:
      return new UserDeletedEvent(payload.id);
    default:
      throw new Error(`Tipo de evento desconocido en el store: ${type}`);
  }
}

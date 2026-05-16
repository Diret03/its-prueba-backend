import { AggregateRoot, IEvent } from '@nestjs/cqrs';
import { randomUUID } from 'crypto';
import { Email } from './value-objects/email.vo';
import { UserCreatedEvent } from './events/user-created.event';
import { UserUpdatedEvent } from './events/user-updated.event';
import { UserDeletedEvent } from './events/user-deleted.event';

interface UserProps {
  id: string;
  firstName: string;
  lastName: string;
  email: Email;
  isActive: boolean;
  isDeleted: boolean;
}

/**
 * Agregado de dominio User con Event Sourcing.
 *
 * El estado NO se muta directamente: los métodos de negocio validan y
 * aplican un Domain Event; el estado se deriva en los manejadores
 * `on<Event>` (los mismos que se reproducen al rehidratar desde el
 * event store con `loadFromHistory`).
 */
export class UserAggregate extends AggregateRoot {
  private props: UserProps = {
    id: '',
    firstName: '',
    lastName: '',
    email: undefined as unknown as Email,
    isActive: true,
    isDeleted: false,
  };

  /** Versión = nº de eventos aplicados (para el event store / concurrencia). */
  private _version = 0;

  // --- Fábricas -----------------------------------------------------------

  /** Crea un nuevo usuario emitiendo UserCreatedEvent. */
  static create(input: {
    firstName: string;
    lastName: string;
    email: string;
  }): UserAggregate {
    const user = new UserAggregate();
    user.apply(
      new UserCreatedEvent(
        randomUUID(),
        input.firstName.trim(),
        input.lastName.trim(),
        Email.create(input.email).value, // valida formato antes de emitir
      ),
    );
    return user;
  }

  /** Reconstruye el agregado reproduciendo su stream de eventos. */
  static fromHistory(events: IEvent[]): UserAggregate {
    const user = new UserAggregate();
    user.loadFromHistory(events);
    return user;
  }

  // --- Comportamiento de negocio -----------------------------------------

  update(changes: {
    firstName?: string;
    lastName?: string;
    email?: string;
    isActive?: boolean;
  }): void {
    const applied: Record<string, unknown> = {};

    if (changes.firstName !== undefined) applied.firstName = changes.firstName.trim();
    if (changes.lastName !== undefined) applied.lastName = changes.lastName.trim();
    if (changes.email !== undefined) applied.email = Email.create(changes.email).value;
    if (changes.isActive !== undefined) applied.isActive = changes.isActive;

    this.apply(new UserUpdatedEvent(this.id, applied));
  }

  delete(): void {
    this.apply(new UserDeletedEvent(this.id));
  }

  // --- Manejadores de eventos (derivan el estado) ------------------------
  // @nestjs/cqrs enruta apply()/loadFromHistory() a estos métodos por
  // nombre: on<NombreDeClaseDelEvento>.

  onUserCreatedEvent(event: UserCreatedEvent): void {
    this.props.id = event.id;
    this.props.firstName = event.firstName;
    this.props.lastName = event.lastName;
    this.props.email = Email.create(event.email);
    this.props.isActive = true;
    this.props.isDeleted = false;
    this._version++;
  }

  onUserUpdatedEvent(event: UserUpdatedEvent): void {
    const c = event.changes as Partial<{
      firstName: string;
      lastName: string;
      email: string;
      isActive: boolean;
    }>;
    if (c.firstName !== undefined) this.props.firstName = c.firstName;
    if (c.lastName !== undefined) this.props.lastName = c.lastName;
    if (c.email !== undefined) this.props.email = Email.create(c.email);
    if (c.isActive !== undefined) this.props.isActive = c.isActive;
    this._version++;
  }

  onUserDeletedEvent(_event: UserDeletedEvent): void {
    this.props.isDeleted = true;
    this._version++;
  }

  // --- Accesores ----------------------------------------------------------

  get id(): string {
    return this.props.id;
  }
  get firstName(): string {
    return this.props.firstName;
  }
  get lastName(): string {
    return this.props.lastName;
  }
  get email(): string {
    return this.props.email.value;
  }
  get isActive(): boolean {
    return this.props.isActive;
  }
  get isDeleted(): boolean {
    return this.props.isDeleted;
  }
  get version(): number {
    return this._version;
  }
}

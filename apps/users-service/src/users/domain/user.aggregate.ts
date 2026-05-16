import { AggregateRoot } from '@nestjs/cqrs';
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
}

/**
 * Agregado de dominio User (DDD). Toda mutación pasa por métodos de
 * negocio que aplican Domain Events (CQRS / @nestjs/cqrs AggregateRoot).
 */
export class UserAggregate extends AggregateRoot {
  private constructor(private props: UserProps) {
    super();
  }

  // --- Fábricas -----------------------------------------------------------

  /** Crea un nuevo usuario y registra el evento de dominio UserCreated. */
  static create(input: {
    firstName: string;
    lastName: string;
    email: string;
  }): UserAggregate {
    const user = new UserAggregate({
      id: randomUUID(),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: Email.create(input.email),
      isActive: true,
    });
    user.apply(
      new UserCreatedEvent(
        user.id,
        user.firstName,
        user.lastName,
        user.email,
      ),
    );
    return user;
  }

  /** Rehidrata el agregado desde la persistencia (sin emitir eventos). */
  static rehydrate(props: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    isActive: boolean;
  }): UserAggregate {
    return new UserAggregate({
      ...props,
      email: Email.create(props.email),
    });
  }

  // --- Comportamiento de negocio -----------------------------------------

  update(changes: {
    firstName?: string;
    lastName?: string;
    email?: string;
    isActive?: boolean;
  }): void {
    const applied: Record<string, unknown> = {};

    if (changes.firstName !== undefined) {
      this.props.firstName = changes.firstName.trim();
      applied.firstName = this.props.firstName;
    }
    if (changes.lastName !== undefined) {
      this.props.lastName = changes.lastName.trim();
      applied.lastName = this.props.lastName;
    }
    if (changes.email !== undefined) {
      this.props.email = Email.create(changes.email);
      applied.email = this.props.email.value;
    }
    if (changes.isActive !== undefined) {
      this.props.isActive = changes.isActive;
      applied.isActive = this.props.isActive;
    }

    this.apply(new UserUpdatedEvent(this.id, applied));
  }

  delete(): void {
    this.apply(new UserDeletedEvent(this.id));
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
}

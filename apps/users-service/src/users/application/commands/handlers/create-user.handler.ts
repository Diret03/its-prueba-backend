import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException, Logger } from '@nestjs/common';
import { CreateUserCommand } from '../impl/create-user.command';
import { UserAggregate } from '../../../domain/user.aggregate';
import { EventSourcedUserRepository } from '../../../infrastructure/event-sourced-user.repository';

@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  private readonly logger = new Logger(CreateUserHandler.name);

  constructor(
    private readonly repo: EventSourcedUserRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(command: CreateUserCommand): Promise<string> {
    if (await this.repo.existsByEmail(command.email.trim().toLowerCase())) {
      throw new ConflictException(
        `Ya existe un usuario con el email ${command.email}`,
      );
    }

    const user = this.publisher.mergeObjectContext(
      UserAggregate.create({
        firstName: command.firstName,
        lastName: command.lastName,
        email: command.email,
      }),
    );

    await this.repo.save(user); // append UserCreatedEvent + snapshot
    user.commit(); // publica el evento -> proyector actualiza READ DB

    this.logger.log(`Usuario creado: ${user.id}`);
    return user.id;
  }
}

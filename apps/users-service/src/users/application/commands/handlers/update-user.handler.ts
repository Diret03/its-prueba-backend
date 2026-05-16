import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { UpdateUserCommand } from '../impl/update-user.command';
import { UserRepository } from '../../../infrastructure/user.repository';

@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler implements ICommandHandler<UpdateUserCommand> {
  private readonly logger = new Logger(UpdateUserHandler.name);

  constructor(
    private readonly repo: UserRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(command: UpdateUserCommand): Promise<void> {
    const existing = await this.repo.findById(command.id);
    if (!existing) {
      throw new NotFoundException(`Usuario ${command.id} no encontrado`);
    }

    if (command.changes.email) {
      const normalized = command.changes.email.trim().toLowerCase();
      if (
        normalized !== existing.email &&
        (await this.repo.existsByEmail(normalized))
      ) {
        throw new ConflictException(
          `Ya existe un usuario con el email ${command.changes.email}`,
        );
      }
    }

    const user = this.publisher.mergeObjectContext(existing);
    user.update(command.changes);

    await this.repo.save(user);
    user.commit(); // publica UserUpdatedEvent

    this.logger.log(`Usuario actualizado: ${user.id}`);
  }
}

import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { UserView } from '@contracts';
import { UpdateUserCommand } from '../impl/update-user.command';
import { EventSourcedUserRepository } from '../../../infrastructure/event-sourced-user.repository';

@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler
  implements ICommandHandler<UpdateUserCommand, UserView>
{
  private readonly logger = new Logger(UpdateUserHandler.name);

  constructor(
    private readonly repo: EventSourcedUserRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(command: UpdateUserCommand): Promise<UserView> {
    const existing = await this.repo.getById(command.id);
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

    await this.repo.save(user); // append UserUpdatedEvent + snapshot
    user.commit(); // publica el evento -> proyector actualiza READ DB

    this.logger.log(`Usuario actualizado: ${user.id}`);
    const view = await this.repo.getSnapshotView(user.id);
    return view!;
  }
}

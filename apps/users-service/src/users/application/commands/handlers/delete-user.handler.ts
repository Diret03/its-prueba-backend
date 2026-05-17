import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { Logger, NotFoundException } from '@nestjs/common';
import { DeleteUserCommand } from '../impl/delete-user.command';
import { EventSourcedUserRepository } from '../../../infrastructure/event-sourced-user.repository';

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler
  implements ICommandHandler<DeleteUserCommand, { id: string }>
{
  private readonly logger = new Logger(DeleteUserHandler.name);

  constructor(
    private readonly repo: EventSourcedUserRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(command: DeleteUserCommand): Promise<{ id: string }> {
    const existing = await this.repo.getById(command.id);
    if (!existing) {
      throw new NotFoundException(`Usuario ${command.id} no encontrado`);
    }

    const user = this.publisher.mergeObjectContext(existing);
    user.delete();

    await this.repo.save(user); // append UserDeletedEvent + borra snapshot
    user.commit(); // publica el evento -> proyector borra de READ DB

    this.logger.log(`Usuario eliminado: ${command.id}`);
    return { id: command.id };
  }
}

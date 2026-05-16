import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { Logger, NotFoundException } from '@nestjs/common';
import { DeleteUserCommand } from '../impl/delete-user.command';
import { UserRepository } from '../../../infrastructure/user.repository';

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand> {
  private readonly logger = new Logger(DeleteUserHandler.name);

  constructor(
    private readonly repo: UserRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute(command: DeleteUserCommand): Promise<void> {
    const existing = await this.repo.findById(command.id);
    if (!existing) {
      throw new NotFoundException(`Usuario ${command.id} no encontrado`);
    }

    await this.repo.deleteById(command.id);

    const user = this.publisher.mergeObjectContext(existing);
    user.delete();
    user.commit(); // publica UserDeletedEvent

    this.logger.log(`Usuario eliminado: ${command.id}`);
  }
}

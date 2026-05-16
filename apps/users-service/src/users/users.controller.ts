import { Controller, Logger } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  USERS_PATTERNS,
  CreateUserMessage,
  UpdateUserMessage,
  DeleteUserMessage,
  FindOneMessage,
  UserView,
} from '@contracts';
import { CreateUserCommand } from './application/commands/impl/create-user.command';
import { UpdateUserCommand } from './application/commands/impl/update-user.command';
import { DeleteUserCommand } from './application/commands/impl/delete-user.command';
import { GetUsersQuery } from './application/queries/impl/get-users.query';
import { GetUserQuery } from './application/queries/impl/get-user.query';

/**
 * El gateway publica los payloads como JSON string para evitar la
 * coerción "[object Object]" del serializador Kafka por defecto.
 * Aquí normalizamos: string -> objeto.
 */
function parse<T>(raw: unknown): T {
  return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
}

/**
 * Punto de entrada Kafka del microservicio. No contiene lógica de
 * negocio: delega en CommandBus (escrituras) y QueryBus (lecturas).
 */
@Controller()
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  // ── Escrituras: eventos Kafka (emit desde el gateway) ──────────────

  @EventPattern(USERS_PATTERNS.CREATE)
  async create(@Payload() raw: unknown) {
    const msg = parse<CreateUserMessage>(raw);
    try {
      await this.commandBus.execute(
        new CreateUserCommand(msg.firstName, msg.lastName, msg.email),
      );
    } catch (err) {
      this.logger.error(`Error creando usuario: ${(err as Error).message}`);
    }
  }

  @EventPattern(USERS_PATTERNS.UPDATE)
  async update(@Payload() raw: unknown) {
    const { id, ...changes } = parse<UpdateUserMessage>(raw);
    try {
      await this.commandBus.execute(new UpdateUserCommand(id, changes));
    } catch (err) {
      this.logger.error(
        `Error actualizando usuario: ${(err as Error).message}`,
      );
    }
  }

  @EventPattern(USERS_PATTERNS.DELETE)
  async remove(@Payload() raw: unknown) {
    const msg = parse<DeleteUserMessage>(raw);
    try {
      await this.commandBus.execute(new DeleteUserCommand(msg.id));
    } catch (err) {
      this.logger.error(`Error eliminando usuario: ${(err as Error).message}`);
    }
  }

  // ── Lecturas: request/reply Kafka (send desde el gateway) ──────────

  @MessagePattern(USERS_PATTERNS.FIND_ALL)
  findAll(): Promise<UserView[]> {
    return this.queryBus.execute(new GetUsersQuery());
  }

  @MessagePattern(USERS_PATTERNS.FIND_ONE)
  findOne(@Payload() raw: unknown): Promise<UserView | null> {
    const msg = parse<FindOneMessage>(raw);
    return this.queryBus.execute(new GetUserQuery(msg.id));
  }
}

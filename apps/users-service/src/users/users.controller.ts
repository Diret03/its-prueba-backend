import { Controller, HttpException, Logger } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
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
 */
function parse<T>(raw: unknown): T {
  return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
}

/**
 * Punto de entrada Kafka del microservicio. TODO es request/reply
 * (`@MessagePattern`): las escrituras devuelven el recurso y los errores
 * de negocio se propagan al gateway como `RpcException` con su statusCode.
 */
@Controller()
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  /**
   * Traduce las excepciones del dominio/aplicación (HttpException) a
   * RpcException({ statusCode, message }) para que el gateway pueda
   * reconstruir el código HTTP correcto.
   */
  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof HttpException) {
        throw new RpcException({
          statusCode: e.getStatus(),
          message: e.message,
        });
      }
      this.logger.error(`Error no controlado: ${(e as Error).message}`);
      throw new RpcException({
        statusCode: 500,
        message: (e as Error).message ?? 'Error interno',
      });
    }
  }

  // ── Escrituras: request/reply, devuelven el recurso ────────────────

  @MessagePattern(USERS_PATTERNS.CREATE)
  create(@Payload() raw: unknown): Promise<UserView> {
    const msg = parse<CreateUserMessage>(raw);
    return this.run(() =>
      this.commandBus.execute(
        new CreateUserCommand(msg.firstName, msg.lastName, msg.email),
      ),
    );
  }

  @MessagePattern(USERS_PATTERNS.UPDATE)
  update(@Payload() raw: unknown): Promise<UserView> {
    const { id, ...changes } = parse<UpdateUserMessage>(raw);
    return this.run(() =>
      this.commandBus.execute(new UpdateUserCommand(id, changes)),
    );
  }

  @MessagePattern(USERS_PATTERNS.DELETE)
  remove(@Payload() raw: unknown): Promise<{ id: string }> {
    const msg = parse<DeleteUserMessage>(raw);
    return this.run(() =>
      this.commandBus.execute(new DeleteUserCommand(msg.id)),
    );
  }

  // ── Lecturas: request/reply ────────────────────────────────────────

  @MessagePattern(USERS_PATTERNS.FIND_ALL)
  findAll(): Promise<UserView[]> {
    return this.run(() => this.queryBus.execute(new GetUsersQuery()));
  }

  @MessagePattern(USERS_PATTERNS.FIND_ONE)
  findOne(@Payload() raw: unknown): Promise<UserView | null> {
    const msg = parse<FindOneMessage>(raw);
    return this.run(() => this.queryBus.execute(new GetUserQuery(msg.id)));
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Inject,
  OnModuleInit,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  USERS_PATTERNS,
  UserView,
  CreateUserMessage,
  UpdateUserMessage,
} from '@contracts';
import { USERS_KAFKA_CLIENT } from './users.tokens';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

/**
 * El API Gateway NO contiene lógica de negocio: traduce HTTP a mensajes
 * Kafka. TODO es request/reply (`send()`): espera la respuesta del
 * microservicio y devuelve el recurso (201/200) o propaga el error de
 * negocio como código HTTP (409/404/400/500).
 */
@Controller('users')
export class UsersController implements OnModuleInit {
  constructor(
    @Inject(USERS_KAFKA_CLIENT) private readonly client: ClientKafka,
  ) {}

  async onModuleInit() {
    // Todos los patrones son request/reply: hay que suscribir sus replies.
    Object.values(USERS_PATTERNS).forEach((p) =>
      this.client.subscribeToResponseOf(p),
    );
    await this.client.connect();
  }

  /**
   * Envía la petición y espera la respuesta. Si el microservicio lanzó
   * una RpcException, reconstruye el HttpException con su statusCode y
   * mensaje original para que el cliente reciba el error correcto.
   */
  private async request<T>(pattern: string, payload: unknown): Promise<T> {
    try {
      return await firstValueFrom(
        this.client.send<T>(pattern, JSON.stringify(payload)),
      );
    } catch (err: any) {
      const status =
        err?.statusCode ?? err?.error?.statusCode ?? err?.status ?? 500;
      const message =
        err?.message ??
        err?.error?.message ??
        (typeof err === 'string' ? err : 'Error procesando la solicitud');
      throw new HttpException(message, Number(status) || 500);
    }
  }

  @Post()
  create(@Body() dto: CreateUserDto): Promise<UserView> {
    const payload: CreateUserMessage = dto;
    return this.request<UserView>(USERS_PATTERNS.CREATE, payload);
  }

  @Get()
  findAll(): Promise<UserView[]> {
    return this.request<UserView[]>(USERS_PATTERNS.FIND_ALL, {});
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<UserView | null> {
    return this.request<UserView | null>(USERS_PATTERNS.FIND_ONE, { id });
  }

  @Put(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserView> {
    const payload: UpdateUserMessage = { id, ...dto };
    return this.request<UserView>(USERS_PATTERNS.UPDATE, payload);
  }

  @Delete(':id')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ id: string }> {
    return this.request<{ id: string }>(USERS_PATTERNS.DELETE, { id });
  }
}

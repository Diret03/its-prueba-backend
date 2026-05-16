import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
 * El API Gateway NO contiene lógica de negocio: solo traduce HTTP a
 * mensajes Kafka.
 *  - Escrituras  -> emit()  (evento, 202 Accepted, consistencia eventual)
 *  - Lecturas    -> send()  (request/reply, devuelve el dato)
 */
@Controller('users')
export class UsersController implements OnModuleInit {
  constructor(
    @Inject(USERS_KAFKA_CLIENT) private readonly client: ClientKafka,
  ) {}

  async onModuleInit() {
    // Para los patrones request/reply hay que suscribir los reply topics.
    this.client.subscribeToResponseOf(USERS_PATTERNS.FIND_ALL);
    this.client.subscribeToResponseOf(USERS_PATTERNS.FIND_ONE);
    await this.client.connect();
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  create(@Body() dto: CreateUserDto) {
    const payload: CreateUserMessage = dto;
    this.client.emit(USERS_PATTERNS.CREATE, JSON.stringify(payload));
    return {
      status: 'accepted',
      message: 'Usuario en proceso de creación (consistencia eventual).',
    };
  }

  @Get()
  findAll(): Promise<UserView[]> {
    return firstValueFrom(
      this.client.send<UserView[]>(USERS_PATTERNS.FIND_ALL, {}),
    );
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<UserView | null> {
    return firstValueFrom(
      this.client.send<UserView | null>(
        USERS_PATTERNS.FIND_ONE,
        JSON.stringify({ id }),
      ),
    );
  }

  @Put(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    const payload: UpdateUserMessage = { id, ...dto };
    this.client.emit(USERS_PATTERNS.UPDATE, JSON.stringify(payload));
    return {
      status: 'accepted',
      message: 'Usuario en proceso de actualización (consistencia eventual).',
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    this.client.emit(USERS_PATTERNS.DELETE, JSON.stringify({ id }));
    return {
      status: 'accepted',
      message: 'Usuario en proceso de eliminación (consistencia eventual).',
    };
  }
}

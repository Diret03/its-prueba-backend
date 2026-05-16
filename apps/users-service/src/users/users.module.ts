import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UserOrmEntity } from './infrastructure/user.orm-entity';
import { DomainEventOrmEntity } from './infrastructure/domain-event.orm-entity';
import { UserProjectionOrmEntity } from './infrastructure/user-projection.orm-entity';
import { EventSourcedUserRepository } from './infrastructure/event-sourced-user.repository';
import { UserProjectionRepository } from './infrastructure/user-projection.repository';
import { CreateUserHandler } from './application/commands/handlers/create-user.handler';
import { UpdateUserHandler } from './application/commands/handlers/update-user.handler';
import { DeleteUserHandler } from './application/commands/handlers/delete-user.handler';
import { GetUsersHandler } from './application/queries/handlers/get-users.handler';
import { GetUserHandler } from './application/queries/handlers/get-user.handler';
import { UserEventHandlers } from './application/events/handlers/user-event.handlers';
import { UserProjectionHandlers } from './application/events/handlers/user-projection.handler';

const CommandHandlers = [
  CreateUserHandler,
  UpdateUserHandler,
  DeleteUserHandler,
];
const QueryHandlers = [GetUsersHandler, GetUserHandler];

@Module({
  imports: [
    CqrsModule,
    // WRITE DB: event store + snapshot
    TypeOrmModule.forFeature([UserOrmEntity, DomainEventOrmEntity], 'write'),
    // READ DB: modelo de lectura
    TypeOrmModule.forFeature([UserProjectionOrmEntity], 'read'),
  ],
  controllers: [UsersController],
  providers: [
    EventSourcedUserRepository,
    UserProjectionRepository,
    ...CommandHandlers,
    ...QueryHandlers,
    ...UserEventHandlers,
    ...UserProjectionHandlers,
  ],
})
export class UsersModule {}

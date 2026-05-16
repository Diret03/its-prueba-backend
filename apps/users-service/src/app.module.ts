import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrmEntity } from './users/infrastructure/user.orm-entity';
import { DomainEventOrmEntity } from './users/infrastructure/domain-event.orm-entity';
import { UserProjectionOrmEntity } from './users/infrastructure/user-projection.orm-entity';
import { UsersModule } from './users/users.module';

const synchronize = (process.env.DB_SYNCHRONIZE ?? 'true') === 'true';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // ── WRITE DB: event store (domain_events) + snapshot (users) ──
    TypeOrmModule.forRootAsync({
      name: 'write',
      useFactory: () => ({
        name: 'write',
        type: 'postgres',
        host: process.env.WRITE_DB_HOST ?? 'localhost',
        port: parseInt(process.env.WRITE_DB_PORT ?? '5433', 10),
        username: process.env.WRITE_DB_USERNAME ?? 'postgres',
        password: process.env.WRITE_DB_PASSWORD ?? 'postgres',
        database: process.env.WRITE_DB_NAME ?? 'users_write',
        entities: [UserOrmEntity, DomainEventOrmEntity],
        synchronize,
      }),
    }),

    // ── READ DB: modelo de lectura (user_projections) ──
    TypeOrmModule.forRootAsync({
      name: 'read',
      useFactory: () => ({
        name: 'read',
        type: 'postgres',
        host: process.env.READ_DB_HOST ?? 'localhost',
        port: parseInt(process.env.READ_DB_PORT ?? '5434', 10),
        username: process.env.READ_DB_USERNAME ?? 'postgres',
        password: process.env.READ_DB_PASSWORD ?? 'postgres',
        database: process.env.READ_DB_NAME ?? 'users_read',
        entities: [UserProjectionOrmEntity],
        synchronize,
      }),
    }),

    UsersModule,
  ],
})
export class UsersServiceModule {}

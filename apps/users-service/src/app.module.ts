import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrmEntity } from './users/infrastructure/user.orm-entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5432', 10),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'users_db',
        entities: [UserOrmEntity],
        // Solo en desarrollo: crea/actualiza la tabla `users` automáticamente.
        synchronize: (process.env.DB_SYNCHRONIZE ?? 'true') === 'true',
      }),
    }),
    UsersModule,
  ],
})
export class UsersServiceModule {}

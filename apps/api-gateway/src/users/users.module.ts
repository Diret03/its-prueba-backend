import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { UsersController } from './users.controller';
import { USERS_KAFKA_CLIENT } from './users.tokens';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: USERS_KAFKA_CLIENT,
        useFactory: () => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: process.env.KAFKA_CLIENT_ID ?? 'its-users',
              brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
            },
            consumer: {
              // Grupo propio para recibir las respuestas de las queries (reply topics).
              groupId: `${process.env.KAFKA_CONSUMER_GROUP ?? 'users-consumer'}-gateway`,
            },
          },
        }),
      },
    ]),
  ],
  controllers: [UsersController],
})
export class UsersModule {}

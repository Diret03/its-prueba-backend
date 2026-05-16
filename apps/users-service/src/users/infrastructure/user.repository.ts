import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UserOrmEntity } from './user.orm-entity';
import { UserAggregate } from '../domain/user.aggregate';

/**
 * Repository Pattern (DDD) sobre TypeORM. Traduce entre el agregado de
 * dominio y la entidad de persistencia, y aporta transacciones ACID.
 */
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(UserOrmEntity)
    private readonly repo: Repository<UserOrmEntity>,
    private readonly dataSource: DataSource,
  ) {}

  /** Inserta el agregado dentro de una transacción ACID. */
  async save(user: UserAggregate): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(UserOrmEntity).save({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isActive: user.isActive,
      });
    });
  }

  async findById(id: string): Promise<UserAggregate | null> {
    const row = await this.repo.findOne({ where: { id } });
    return row ? this.toAggregate(row) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.repo.count({ where: { email } });
    return count > 0;
  }

  async findAll(): Promise<UserOrmEntity[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findOneRaw(id: string): Promise<UserOrmEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  async deleteById(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(UserOrmEntity).delete({ id });
    });
  }

  private toAggregate(row: UserOrmEntity): UserAggregate {
    return UserAggregate.rehydrate({
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      isActive: row.isActive,
    });
  }
}

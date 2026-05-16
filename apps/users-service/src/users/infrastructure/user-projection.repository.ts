import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserProjectionOrmEntity } from './user-projection.orm-entity';

/**
 * Acceso al modelo de lectura (READ DB). Lo escribe el proyector y lo
 * leen los query handlers.
 */
@Injectable()
export class UserProjectionRepository {
  constructor(
    @InjectRepository(UserProjectionOrmEntity, 'read')
    private readonly repo: Repository<UserProjectionOrmEntity>,
  ) {}

  findAll(): Promise<UserProjectionOrmEntity[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  findOne(id: string): Promise<UserProjectionOrmEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  // --- Operaciones del proyector ---

  async insert(row: UserProjectionOrmEntity): Promise<void> {
    await this.repo.save(row);
  }

  async apply(
    id: string,
    changes: Partial<UserProjectionOrmEntity>,
  ): Promise<void> {
    const current = await this.repo.findOne({ where: { id } });
    if (!current) return;
    await this.repo.save({
      ...current,
      ...changes,
      updatedAt: new Date(),
      version: current.version + 1,
    });
  }

  async remove(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
